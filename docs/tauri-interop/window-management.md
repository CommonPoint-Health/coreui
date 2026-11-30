# Window management

Part of the [Tauri interop plan](README.md), milestone T1. Defines `WINDOW_BACKEND` and
`TauriWindowBackend` (both in `cpui-tauri-bridge`, `src/lib/window/`): what a user can do to the
window, and what the `ui` components need to know about it.

## Upstream sources

Under `CPUI_REFERENCE_DIR`, read-only:

| File | Use it for |
|---|---|
| `gtk-main/gtk/gtkwindowhandle.c` | drag to move, titlebar click actions (`perform_titlebar_action`, fallback), window menu |
| `gtk-main/gtk/gtkwindow.c` | state flags (maximized, fullscreen, tiled edges, focus), close request, deletable / resizable |
| `gtk-main/gdk/wayland/gdksettings-wayland.c` | the settings keys and their defaults (button layout, titlebar actions, double-click time, drag threshold) |
| `libadwaita-main/src/adw-application-window.c`, `adw-window.c` | what libadwaita adds on top (content-only windows, breakpoints) |

## The backend interface

In `cpui-tauri-bridge`. The `ui` components talk only to this interface, so stories and unit tests
run them against a fake (`cpui-tauri-bridge/ui/testing`) without Tauri.

```ts
export interface WindowBackend {
  // state (signals, updated from window events)
  readonly maximized: Signal<boolean>;
  readonly fullscreen: Signal<boolean>;
  readonly minimized: Signal<boolean>;
  readonly focused: Signal<boolean>;            // false = backdrop
  readonly tiled: Signal<TiledEdges | null>;    // Linux only; null where unknown
  readonly resizable: Signal<boolean>;
  readonly deletable: Signal<boolean>;          // closable
  readonly platform: WindowPlatform;            // 'linux' | 'macos' | 'windows' | 'web'
  readonly composited: Signal<boolean>;         // Linux: can the frame be transparent (D7)
  readonly settings: Signal<WindowManagerSettings>; // button layout, titlebar actions, timings

  // actions
  minimize(): Promise<void>;
  toggleMaximize(): Promise<void>;
  setFullscreen(on: boolean): Promise<void>;
  close(): Promise<void>;                       // goes through close-request
  startMove(event: PointerEvent): Promise<void>;
  startResize(edge: ResizeEdge, event: PointerEvent): Promise<void>;
  setFrameExtents(extents: FrameExtents): Promise<void>; // Linux: shadow margin → input shape, frame extents
  showWindowMenu(event: PointerEvent | KeyboardEvent): Promise<void>;
  lower(): Promise<void>;                       // titlebar action "lower"
}

export const WINDOW_BACKEND = new InjectionToken<WindowBackend>('WindowBackend');
```

`provideTauriBridge()` provides `TauriWindowBackend` inside Tauri and a `web` backend (no
controls, inert handle) outside it.

## Tauri mapping

Lower layers first (README, section 3). "Shim" means a command in our Rust plugin.

| Function | Layer | How |
|---|---|---|
| Minimize, maximize, restore, toggle | Tauri core | `getCurrentWindow().minimize()`, `toggleMaximize()` |
| Fullscreen | Tauri core | `setFullscreen()`; macOS also has the native green-button fullscreen |
| Close | Tauri core | `close()` → `onCloseRequested` (see below) |
| Move by drag | Tauri core | `startDragging()` from `CpuiWindowHandle` after GTK's drag threshold. Not `data-tauri-drag-region`: it hard-codes double-click = maximize and ignores the OS setting |
| Resize from edges | OS / Tauri core | macOS native; Windows Tauri's undecorated resize borders; Linux `startResizeDragging(direction)` from `CpuiWindow`'s edge zones (`window-chrome.md`) |
| Input shape, frame extents | shim (Linux) | `gdk_window_input_shape_combine_region` to the content plus resize zones; `_GTK_FRAME_EXTENTS` on X11, window geometry on Wayland, so the compositor tiles to the content and not the shadow (D7) |
| State events | Tauri core | `onResized` + `isMaximized()` / `isFullscreen()` / `isMinimized()`, `onFocusChanged`, `onScaleChanged` |
| Tiled edges | shim (Linux) | GDK window state `GDK_WINDOW_STATE_*_TILED` from the GTK window; event on change |
| Titlebar actions | shim | read from the OS (below) |
| Window menu | shim / ours | Windows: system menu (`GetSystemMenu` + `TrackPopupMenu`, result as `WM_SYSCOMMAND`). Linux: `gdk_window_show_window_menu` with a synthesized button event (review item 2). macOS: none (no window menu on macOS). Fallback: an `CpuiPopoverMenu` with Minimize, Maximize / Restore, Always on Top, Close |
| Always on top | Tauri core | `setAlwaysOnTop()`, offered in the fallback window menu |
| Title | Tauri core | `setTitle()` kept in sync with `document.title` (Angular `Title` service) so the taskbar, Alt-Tab and the Window menu show it |
| Persistence | official plugin | `tauri-plugin-window-state` (size, position, maximized, monitor). The bridge documents it; on Linux the saved size includes the shadow margin, so the bridge corrects for it (review item 4) |
| Lower | Tauri core / shim | no Tauri API; Linux `gdk_window_lower`, Windows `SetWindowPos(HWND_BOTTOM)`; omit on macOS |

### Titlebar actions

GTK reads them as `gtk-titlebar-double-click`, `-middle-click`, `-right-click` with the values
`toggle-maximize`, `toggle-maximize-horizontally`, `toggle-maximize-vertically`, `minimize`,
`lower`, `menu`, `none` (`gtkwindowhandle.c` `perform_titlebar_action_fallback`). The bridge
keeps that vocabulary on every platform:

| Platform | Source | Defaults |
|---|---|---|
| GNOME / GTK desktops | portal `org.gnome.desktop.wm.preferences` → GSettings (`action-*-click-titlebar`) | `toggle-maximize`, `none`, `menu` |
| KDE Plasma | `kwinrc` `[Windows] TitlebarDoubleClickCommand` (via portal `org.kde.kwin` or the file) | maximize, none, menu |
| macOS | `NSUserDefaults` `AppleActionOnDoubleClick` (`Maximize` = zoom, `Minimize`, `None`) | zoom, none, none |
| Windows | fixed by the OS | toggle-maximize, none, menu |

`toggle-maximize-horizontally` / `-vertically` have no Tauri equivalent; they fall back to
`toggle-maximize`, as GTK's own fallback does on platforms without them.

### Close and quit

- `CpuiWindow` exposes `canClose` (input, like `CpuiDialog`'s, decision 0021) and a
  `closeAttempt` output. The backend subscribes to `onCloseRequested`; when `canClose` is false
  it calls `preventDefault()` and emits `closeAttempt` so the app can show an alert dialog, then
  call `close()` again with a force flag (`destroy()`).
- Quit (Cmd+Q, the app menu's Quit, session end) arrives in Rust as `RunEvent::ExitRequested`.
  The plugin forwards it as an event; the bridge offers `onQuitRequested` with the same veto
  pattern. Session-end on Linux and Windows cannot be vetoed indefinitely; document the timeout.

### Keyboard

Window-manager shortcuts (Super+Up, Alt+F7, Win+Arrow, Ctrl+Cmd+F) stay with the OS. The bridge
adds only the app-level ones users expect, registered through `CpuiShortcutRegistry`
(decision 0030) so they show in the shortcuts dialog and respect text-field rules:

| Action | Linux / Windows | macOS |
|---|---|---|
| Close window | `<Primary>w` | `<Primary>w` |
| Fullscreen | `F11` | `<Primary><Control>f` (native menu item when the global menu is on) |
| Minimize | – | `<Primary>m` |
| Window menu | `Alt+Space` (OS on Windows; ours on Linux if Mutter / KWin do not handle it for the window) | – |

They are opt-out per app (`provideTauriBridge({ window: { shortcuts: false } })`).

### Multiple windows

Each Tauri window runs its own webview and Angular app instance, so every backend is per-window
(`getCurrentWindow()`). The bridge adds `openWindow(label, url, options)` that applies the same
chrome configuration as the main window (`window-chrome.md`) so apps do not repeat it.

## Review questions (T0)

1. Does `onResized` fire for every maximize / restore / fullscreen change on all three platforms,
   or are separate events needed? (Known gaps: Linux tiled ↔ maximized transitions.)
2. Does `gdk_window_show_window_menu` work for an undecorated GTK3 window under Mutter and KWin?
3. Session-end: can `ExitRequested` hold the session on GNOME and Windows, and for how long?
4. Does `tauri-plugin-window-state` restore correctly with the Linux shadow margin (D7), or does
   the bridge need to save the content rect itself?
