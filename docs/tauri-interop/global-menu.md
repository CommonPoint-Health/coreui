# Global menu

Part of the [Tauri interop plan](README.md), milestone T4. Moves an app's `CpuiMenuBar` into the
system menu bar where the desktop has one, keeps it in sync, and hides the in-window bar.

## Where a global menu exists

| Desktop | Global menu | Protocol | Implementation |
|---|---|---|---|
| macOS | always | `NSApp.mainMenu` | Tauri core JS menu API (`@tauri-apps/api/menu`) |
| KDE Plasma, Wayland | when the Global Menu applet is on a panel | DBusMenu (`com.canonical.dbusmenu`) + `org_kde_kwin_appmenu` protocol on the window's `wl_surface` | plugin (D8) |
| KDE Plasma, X11 | same | DBusMenu + `_KDE_NET_WM_APPMENU_SERVICE_NAME` / `_KDE_NET_WM_APPMENU_OBJECT_PATH` window properties | plugin (D8) |
| Unity, Xfce / MATE / Budgie AppMenu plugins, other registrar hosts (X11) | when the registrar runs | DBusMenu + `com.canonical.AppMenu.Registrar.RegisterWindow(xid, path)` | plugin (D8) |
| any of the above with `appmenu-gtk-module` loaded into our process | when the module is loaded | the module exports GTK menus itself | plugin hands the menu to the module (below) |
| GNOME | no | – | in-window bar (or the app's primary menu) |
| Windows | no | – | in-window bar |
| browser | no | – | in-window bar |

Rule: the menu is in exactly one place. If no host is detected, or the host disappears (applet
removed; on Wayland the `org_kde_kwin_appmenu_manager` global goes away, on X11 KDE's appmenu
service or the registrar leaves the bus, `NameOwnerChanged`), the in-window bar comes back. `StatusNotifierItem` (tray) is not used.

## Upstream sources

| File | Use it for |
|---|---|
| `gtk-main/gtk/gtkapplication-quartz-menu.c`, `gtkapplication-quartz.c` | how GTK maps a menu model onto `NSMenu`: app menu, standard items, accelerators, live updates |
| `gtk-main/gtk/gtkmenutracker.c`, `gtkmenutrackeritem.c` | walking a menu model into sections / submenus and tracking changes |
| `gtk-main/gtk/gtkpopovermenubar.c` | the in-window bar's model (already ported as `CpuiMenuBar`) |

## Core hooks

- `CpuiMenuBar` exposes a read-only model: `items(): Signal<readonly CpuiMenuBarItemModel[]>`, each
  with its label and its `CpuiPopoverMenu`. Menus, sections and items expose the inputs already
  there (`label`, `disabled`, `accel`, `iconName`, `submenu`, kind, `checked`, section `label` and
  `displayHint`).
- `CpuiMenuItem.activate()`: public; runs the same path as a click (toggle check / radio, emit
  `activated`). Native activations call it.
- `CPUI_MENU_BAR_PRESENTER`: `{ present(bar: CpuiMenuBar): CpuiMenuBarPresentation }`, where the
  presentation says `inline` or `native` (a signal, since a host can come and go). When native,
  `CpuiMenuBar` keeps its content projected (queries and outputs keep working) but sets `hidden`
  and `inert` on its host so it takes no space and no focus. The default presenter is inline.

## Bridge: `NativeMenuPresenter`

In `cpui-tauri-bridge` (`src/lib/menu/`), provided as `CPUI_MENU_BAR_PRESENTER` by
`provideTauriBridge()`.

1. **Serialize.** Walk the model into a plain tree: stable ids (`menuIndex/sectionIndex/itemIndex`
   plus the item's `id` attribute when the app sets one, so re-orders do not rebind actions),
   label with the mnemonic (`_File` in GTK → `&File` / `_File` per target), accelerator, kind,
   checked, enabled, icon name (Linux only), sections as separators (with header labels where the
   target supports them), submenus. Inline-button and circular-button sections (decision 0027)
   become ordinary items: native menus have no button rows.
2. **Diff.** An `effect` over the model's signals produces patches (`setText`, `setEnabled`,
   `setChecked`, structural rebuild of one submenu). Native menus are rebuilt only where needed.
3. **Activate.** Native activations arrive with the id; the presenter calls the item's
   `activate()` inside the Angular zone-less change-detection path.
4. **Accelerators.** GTK format → Tauri format: `<Primary>` → `CmdOrCtrl`, `<Control>` → `Ctrl`
   (on macOS `Ctrl`, not Cmd), `<Shift>`, `<Alt>` → `Alt` / `Option`, key names (`Delete`,
   `Page_Up` → `PageUp` …). Unconvertible accelerators are shown as text only. Reuse the parser
   from `commonpoint-health-coreui/shortcuts` (decision 0030).
5. **Shortcut de-duplication.** When an item's accelerator is native, the native menu fires the
   action. The presenter tells `CpuiShortcutRegistry` to skip bindings whose action is a native
   menu item, so one key press runs one action. Review item 2 checks the event order per webview.

## macOS specifics

- **App menu.** macOS puts the first submenu under the app name. The presenter prepends one with
  About, Settings… (`<Primary>comma`), Services, Hide, Hide Others, Show All, Quit
  (`PredefinedMenuItem`s), and moves matching app items into it by role.
- **Roles.** A `data-cpui-menu-role` attribute on `cpui-menu-item`s
  (`about | preferences | quit | close-window | minimize | zoom | fullscreen | undo | redo | cut |
  copy | paste | select-all | help`) places items in the standard menus and lets macOS-native
  predefined items replace them (keeping the app's action for `about`, `preferences`, `quit`).
- **Edit menu.** Always present, from predefined items: without it Cmd+C / V / X / Z / A do not
  reach text fields in WKWebView.
- **Window and Help menus.** `setAsWindowsMenuForNSApp()` (window list, Minimize, Zoom, Bring All
  to Front) and `setAsHelpMenuForNSApp()` (menu search). The app's own "Window" / "Help" submenus
  are merged into them by role or label.
- Icons in items are dropped (not macOS style). Mnemonics are dropped.

## Linux specifics (D8)

Our own exporter in the plugin (`menu/dbusmenu.rs`): implements `com.canonical.dbusmenu`
(`GetLayout`, `GetGroupProperties`, `GetProperty`, `Event`, `EventGroup`, `AboutToShow`,
`AboutToShowGroup`, signals `LayoutUpdated`, `ItemsPropertiesUpdated`) with `zbus`, one object per
window at `/MenuBar/<window-label>` on the app's session-bus connection. Properties: `label` (with
`_` mnemonics), `enabled`, `visible`, `type` (`separator`), `toggle-type` / `toggle-state`,
`shortcut`, `icon-name`, `children-display`. The serialized tree from the bridge is the layout;
patches become `ItemsPropertiesUpdated` or a `LayoutUpdated` for the changed subtree.

Registration:

- **Wayland** (`menu/kde_wayland.rs`): bind `org_kde_kwin_appmenu_manager` and call
  `create(wl_surface)` then `set_address(service_name, object_path)` on the window's surface.
  The surface comes from the GTK window (`gdk_wayland_window_get_wl_surface`), and the protocol
  objects must be created on GDK's own `wl_display` connection
  (`gdk_wayland_display_get_wl_display`), not a second connection, or KWin cannot match the
  surface.
- **X11** (`menu/kde_x11.rs`): set `_KDE_NET_WM_APPMENU_SERVICE_NAME` and
  `_KDE_NET_WM_APPMENU_OBJECT_PATH` on the toplevel's XID.

- **AppMenu registrar** (`menu/registrar.rs`, X11): call
  `com.canonical.AppMenu.Registrar.RegisterWindow(xid, object_path)` on our bus connection, and
  again when the registrar restarts; `UnregisterWindow` when the window closes or the menu goes
  back inline. The registrar has no Wayland form: on Wayland only the KDE protocol is used.
- **`appmenu-gtk-module`** (`menu/gtk_module.rs`): the module, when listed in `GTK_MODULES` /
  the `gtk-modules` setting, loads into every GTK3 process, ours included. It exports any
  `GtkMenuBar` it finds and registers the toplevel with the registrar or KDE itself. Two
  registrations for one window must not happen, so when the plugin finds the module loaded
  (`gtk_module` symbols present / the module in GTK's loaded list):
  1. it does not register its own exporter for that window;
  2. it hands the serialized tree to Tauri's window menu (muda builds a `GtkMenuBar` in the GTK
     window), which the module exports and hides from the window;
  3. activations come back through Tauri's menu events, into the same `activate()` path.
  If the module is loaded but no host is running, the module leaves the `GtkMenuBar` visible.
  The plugin then removes the muda menu and the in-window `CpuiMenuBar` comes back. Review item 5
  checks that muda's `GtkMenuBar` carries everything the serializer emits (check / radio,
  accelerators, sections); what it cannot carry is a known limitation of this path.

Detection, in this order: `appmenu-gtk-module` loaded → module path; Wayland with the
`org_kde_kwin_appmenu_manager` global → KDE protocol; X11 with KDE's appmenu service
(`org.kde.kappmenu`) → window properties; X11 with `com.canonical.AppMenu.Registrar` → registrar;
otherwise inline. Both are watched so the in-window bar returns if the host
goes away. Linux menu items keep icons and mnemonics (DBusMenu supports both).

## Review questions (T0)

1. Does Tauri's JS menu API cover check items, enable / text updates and predefined items fully,
   or do any need the Rust side?
2. On macOS, does WKWebView see the key event before `NSMenu.performKeyEquivalent`? Which handler
   wins for `<Primary>`-shortcuts the page also binds?
3. Does KWin accept the appmenu address from a sandboxed (Flatpak) Tauri app, and does the
   global menu reach the exporter through the sandbox's bus proxy? Same for the registrar.
4. Does the in-window bar's Alt / F10 behaviour need a counterpart when the menu is global
   (Plasma opens the global menu with Alt+F3 itself)?
5. Does muda's `GtkMenuBar` (Tauri's Linux window menu) support every item kind and property the
   serializer emits, and can it be removed and re-added at run time without recreating the window?
6. On Plasma X11, KDE also runs a registrar: register through the window properties only, or
   both? (Assumption: properties only, to avoid duplicates.)
