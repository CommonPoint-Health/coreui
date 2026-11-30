# Tauri interop – project plan

Drafted 2026-11-27; revised the same day with the maintainer's answers (section 7, 8).
Status: **planning**. Decisions D1–D11 are settled; the only open question is CI runners (Q7, section 8).

This track makes CommonPoint Health CoreUI apps feel native when they run as Tauri 2 desktop apps: window
chrome and window controls, window management, system appearance that the webview cannot read,
and the menu bar moved into the system's global menu where there is one.

It is **separate from the rest of the project**: it is not part of the roadmap
(`docs/spec/roadmap.md`), not tracked in `docs/status.md`, and adds no rows to the inventories.
Progress is tracked in this folder. It touches the core library only through the small hooks
listed under [Core library hooks](#core-library-hooks).

| Document | Covers |
|---|---|
| this file | scope, architecture, packages, milestones, decisions, open questions, risks |
| [`window-management.md`](window-management.md) | the window backend: state, actions, titlebar gestures, close and quit, title, persistence |
| [`window-chrome.md`](window-chrome.md) | `CpuiWindowControls`, `CpuiWindowHandle`, `CpuiWindow` frame and resize edges; per-OS chrome |
| [`appearance.md`](appearance.md) | native appearance readers (portal, GSettings, macOS, Windows) feeding `ThemeService` / `AccentService` |
| [`global-menu.md`](global-menu.md) | exporting `CpuiMenuBar` to the macOS menu bar and KDE Plasma's global menu (DBusMenu), hiding the in-window bar |
| [`testing.md`](testing.md) | unit, Rust, Storybook and manual platform testing |

---

## 1. Goals

1. **Window chrome.** Native window decorations are turned off and reimplemented by the webview
   and the Rust plugin: title bar, window controls, frame, shadow and resize edges. The one
   exception is macOS, which keeps its native close / minimize / zoom buttons (D6). Controls are
   placed in `CpuiHeaderBar` the way GTK's `GtkWindowControls` places them, following the OS's
   button layout.
2. **Window management.** Everything a user expects of a desktop window: move by dragging the
   header bar, resize from the edges and corners, the OS's double-, middle- and right-click
   titlebar actions, maximize / restore / minimize / fullscreen, the window menu, close with a
   veto, quit, snap and tiling where the OS offers it, focus (backdrop) state, window title, size
   and position restored on the next start.
3. **Appearance shims.** Read the system settings the webview does not expose or exposes wrongly
   (colour scheme, accent colour, contrast, reduced motion, text scaling, window-manager
   preferences) and feed them into the existing theming services, live. Text scaling is applied;
   the library's own fonts stay in use (Q5).
4. **Global menu.** Where the desktop has a global menu (macOS always; KDE Plasma on Wayland and
   X11 when the Global Menu applet is present; any desktop running a
   `com.canonical.AppMenu.Registrar` host, such as Unity and the Xfce / MATE / Budgie AppMenu
   plugins; processes where `appmenu-gtk-module` is loaded), export the app's `CpuiMenuBar` to it
   over the platform's own protocol (`NSMenu`; DBusMenu with the KDE Wayland protocol, KDE X11
   window properties or the AppMenu registrar), keep it in sync, route activations back, and hide
   the in-window bar. Elsewhere the in-window bar stays.
5. **No regressions outside Tauri.** The same app build runs in a browser: the bridge detects that
   it is not in Tauri and every component falls back to plain web behaviour.

## 2. Non-goals

- **Mobile.** Tauri iOS / Android are not supported. No code targets mobile, not even a stub:
  the scaffold's `mobile.rs`, its `cfg(mobile)` branches and the iOS / Android bindings are
  removed in T0.
- Tray icons / `StatusNotifierItem`.
- Re-theming native window decorations (Windows Mica / acrylic, macOS vibrancy): native
  decorations are off.
- Native context menus, native file / message dialogs, notifications, auto-update. Tauri's
  official plugins cover these; apps use them directly.
- Electron or any other shell.

## 3. Layering: Platform-First, extended to the desktop

Decision 0041's order, with the Tauri layers inserted before our own code. Use the lowest layer
that does the job; build on it rather than replacing it.

1. **HTML / CSS** – media queries (`prefers-color-scheme`, `prefers-contrast`,
   `prefers-reduced-motion`, `forced-colors`), the CSS `AccentColor` keyword, `document.title`.
2. **Angular / CDK** – as in the core library.
3. **Tauri core JS API** (`@tauri-apps/api`): `window` (minimize, maximize, `startDragging`,
   `startResizeDragging`, `onCloseRequested`, `onFocusChanged`, `onResized`, `theme()` …) and
   `menu` (`Menu`, `Submenu`, `PredefinedMenuItem`, `setAsAppMenu`).
4. **Official Tauri plugins** – `tauri-plugin-window-state` for size / position persistence,
   `tauri-plugin-os` only if `navigator` cannot tell the platform reliably.
5. **Our Rust plugin** (`crates/tauri-plugin-cpui-tauri-bridge`) – only what layers 1–4 leave:
   portal / GSettings reads, macOS and Windows preference reads, DBusMenu export and its
   registration (KDE, AppMenu registrar), the Linux input shape and tiled state, Windows snap-layout hit testing, the
   window menu.

Every Rust command says in a doc comment which lower layer was tried and why it is not enough.

## 4. Architecture

```
┌──────────────────────────── Angular app (webview) ─────────────────────────────┐
│ commonpoint-health-coreui (core)                                                        │
│   CpuiHeaderBar ◄── CPUI_HEADER_BAR_CONTEXT ──────────────┐                      │
│   ThemeService / AccentService ◄── CPUI_SYSTEM_APPEARANCE │◄─────────┐          │
│   CpuiMenuBar ── CPUI_MENU_BAR_PRESENTER ─────────────────┼────┐     │          │
│                                                         │    │     │          │
│ cpui-tauri-bridge/ui                                      │    │     │          │
│   CpuiWindow (provides title buttons) ───────────────────┘    │     │          │
│   CpuiWindowControls   CpuiWindowHandle                        │     │          │
│          │                                                   │     │          │
│ cpui-tauri-bridge (src)                                        ▼     │          │
│   WINDOW_BACKEND ◄─ TauriWindowBackend   NativeMenuPresenter  TauriSystemAppearance
│          └────────── @tauri-apps/api (core window/menu) + typed invoke ────────┤
└──────────────────────────────────────┬─────────────────────────────────────────┘
                                       │ IPC (permissioned commands, events)
┌──────────────────────────────────────▼─────────────────────────────────────────┐
│ tauri-plugin-cpui-tauri-bridge (Rust)                                            │
│   appearance/{portal,gsettings,kde,macos,windows}.rs                           │
│   window/{titlebar_actions,window_menu,input_shape,tiling,snap_layouts}.rs     │
│   menu/{dbusmenu,kde_wayland,kde_x11,registrar,gtk_module}.rs (macOS: Tauri API) │
└────────────────────────────────────────────────────────────────────────────────┘
```

### Packages

One TypeScript package, `cpui-tauri-bridge`, with two entry points (D1, D2):

| Path | Import | Contents |
|---|---|---|
| `projects/cpui-tauri-bridge/ui/src/` | `cpui-tauri-bridge/ui` | the new Adwaita-styled components: `CpuiWindow`, `CpuiWindowControls`, `CpuiWindowHandle`, their styles, stories |
| `projects/cpui-tauri-bridge/ui/testing/` | `cpui-tauri-bridge/ui/testing` | CDK harnesses for the components, a fake window backend for tests and stories |
| `projects/cpui-tauri-bridge/src/` | `cpui-tauri-bridge` | everything else: `provideTauriBridge()`, `isTauri()`, platform detection, typed `invoke` wrappers for the plugin's commands (the plugin's guest bindings), `WINDOW_BACKEND` and `TauriWindowBackend`, `TauriSystemAppearance`, `NativeMenuPresenter`, the menu serializer and accelerator conversion |
| `crates/tauri-plugin-cpui-tauri-bridge/` | Rust crate | the plugin (section 3, layer 5) |
| `demo-tauri-app/` | – | a Tauri shell around `demo-base-app` for manual testing |

Inside `src/`, code is grouped by area: `src/lib/{core,window,appearance,menu}/`. Inside `ui/`,
one folder per component under `ui/src/lib/`, as the core library lays out its entry points.

The `ui` components follow every core-library convention (CLAUDE.md §5, §6, §9, §10): Adwaita
names (`cpui-window-controls`, `CpuiWindowControls`), ported styles with traceability comments,
`$localize`, harnesses, stories, the definition of done. They import `commonpoint-health-coreui` and
`commonpoint-health-coreui/styles`; the core library never imports the bridge.

### Core library hooks

Small, backwards-compatible changes in `commonpoint-health-coreui`, each with its own decision record:

| Hook | Change | Why |
|---|---|---|
| `CPUI_SYSTEM_APPEARANCE` | optional token read by `ThemeService` and `AccentService` | WebKitGTK does not follow the portal's colour scheme, accent or contrast |
| `data-cpui-reduced-motion` | attribute alongside the `motion` mixin's media query, set by `ThemeService` when a source supplies it | the webview's `prefers-reduced-motion` may not follow GNOME's `enable-animations` |
| text scale | `CPUI_SYSTEM_APPEARANCE.textScale`; `ThemeService` sets `--cpui-text-scale` and the root `font-size` from it (Q5, `appearance.md`) | the library's text sizes are in `rem`, so the system text-scaling factor reaches every component without touching font families |
| system font fallback | `_typography.scss` appends `--cpui-system-document-font` / `--cpui-system-monospace-font` to the family stacks, after the bundled fonts and before the generic OS fallbacks (Q5) | glyphs the bundled fonts lack (Arabic, CJK) come from the user's chosen system font instead of an arbitrary one |
| system accent policy | `AccentService` adjusts a system accent lighter or darker, whichever is the smaller change, to reach AA (D9, `appearance.md`) | the maintainer's rule for system accents; today's `darken-fill` only darkens |
| `data-cpui-backdrop` | `[data-cpui-backdrop]` versions of libadwaita's `:backdrop` rules for header bars (D5) | a desktop window has a backdrop state; CLAUDE.md §6.2 deletes those rules for the web |
| `CPUI_MENU_BAR_PRESENTER` | optional token read by `CpuiMenuBar`; a public read-only model of its items | hide the in-window bar and export it |
| `CpuiMenuItem.activate()` | public method (today activation is internal to the click handler) | native menu activations must run the same path |
| split views narrow title buttons | `CpuiNavigationSplitView` / `CpuiOverlaySplitView` give the sidebar only start buttons and the content only end buttons, as `adw-header-bar.c` does | a two-pane window must not show controls twice |

`CPUI_HEADER_BAR_CONTEXT` already has `startTitleButtons` / `endTitleButtons`, and navigation
pages already pass them through, so the window controls need no header-bar change.

---

## 5. Milestones

Each milestone ends with a review by the maintainer. Tick items here; once building starts, a
`status.md` in this folder carries per-component checklists (section 6).
T2–T4 can run in parallel once T1 is done; T3 does not need T1.

### T0 – Review and foundation
- [ ] Review: answer the per-document "Review" sections; write findings into each document;
      maintainer accepts.
- [ ] Decision records for D1–D11 in `docs/decisions/`.
- [ ] Spikes, each a throwaway branch with a short write-up in the relevant document:
  - [ ] S2 Windows 11 snap layouts over a webview-drawn maximize button (`WM_NCHITTEST` →
        `HTMAXBUTTON`). See `window-chrome.md`.
  - [ ] S4 What each webview reports for the media queries and `AccentColor` (WebKitGTK,
        WKWebView, WebView2) against the real system setting. See `appearance.md`.
  - [ ] S5 Linux transparent-window performance with WebKitGTK (Option A is decided, D7; this
        finds the costs early: resize smoothness, compositing, X11 without a compositor).
- [ ] Scaffolding cleanup:
  - [ ] Remove the stale `ngx-cpui-tauri-bridge` project from `angular.json` and its reference in
        `tsconfig.json` (the folder does not exist).
  - [ ] Point the `cpui-tauri-bridge` paths in `tsconfig.json` at sources
        (`./projects/cpui-tauri-bridge/src/public-api.ts`; `cpui-tauri-bridge/ui` →
        `./projects/cpui-tauri-bridge/ui/src/public-api.ts`), not at `dist/`.
  - [ ] Fix `ui/ng-package.json`: its `entryFile` is `public-api.ts` but the file is
        `ui/src/public-api.ts`. Remove the empty `ui/lib/` folder.
  - [ ] Replace the CLI boilerplate README (it describes `npm publish`, which CLAUDE.md forbids);
        remove the `lib-cpui-tauri-bridge` placeholder component and the `CpuiTauriBridgeUi` stub.
  - [ ] Remove all mobile code from the crate: `mobile.rs`, `cfg(mobile)` / `cfg(desktop)`
        branches in `lib.rs`, the iOS / Android plugin bindings and the `links` key if only
        mobile needs it.
  - [ ] SPDX lines on every TS and Rust file; `license = "LGPL-3.0-or-later"`, real `authors`
        and `description` in `Cargo.toml`; `"license"` in the package's `package.json`.
  - [ ] `@tauri-apps/api` as a peer dependency of `cpui-tauri-bridge` (D3); a test setup file with
        `@tauri-apps/api/mocks`.
  - [ ] Remove `ping`; define the permission set (one permission per command, `default` grants
        the read-only ones).
  - [ ] `demo-tauri-app/` with `src-tauri/` loading `demo-base-app`; npm scripts
        `tauri:dev`, `tauri:build`.
  - [ ] `cargo fmt --check`, `cargo clippy -D warnings`, `cargo test` as `npm run` scripts.
        CI wiring waits for the runner decision (Q7).

### T1 – Window backend and management (`window-management.md`)
- [ ] `WindowBackend` interface and `WINDOW_BACKEND` token in `cpui-tauri-bridge`; fake backend in
      `cpui-tauri-bridge/ui/testing`.
- [ ] `TauriWindowBackend`: state signals, actions, close request, quit request, title sync.
- [ ] Titlebar actions (double / middle / right click) read from the OS (needs T3's settings
      reader; until then, the OS defaults table in `window-management.md`).
- [ ] Window menu: native on Windows and Linux where it works, `CpuiPopoverMenu` fallback.
- [ ] Persistence through `tauri-plugin-window-state`, corrected for the Linux shadow margins.
- [ ] Linux tiled-edge state (shim), for frame styling.

### T2 – Window chrome (`window-chrome.md`)
- [x] Icons: `window-minimize-symbolic`, `window-maximize-symbolic`, `window-restore-symbolic`
      (added to `icons/` by the maintainer, Q4; icon font rebuilt 2026-11-27). No longer blocks
      `CpuiWindowControls`.
- [ ] `CpuiWindowControls` (decoration-layout parsing ported from `gtkwindowcontrols.c`, styles
      from `_header-bar.scss` `windowcontrols`).
- [ ] `CpuiWindowHandle` (gesture handling ported from `gtkwindowhandle.c`).
- [ ] `CpuiWindow`: title buttons through `CPUI_HEADER_BAR_CONTEXT`; `data-cpui-window-state` /
      `data-cpui-backdrop`; the frame (radius, shadow), resize zones and input shape on Linux and
      Windows; header-bar inset for the traffic lights on macOS.
- [ ] Split views narrow title buttons per pane (core hook).
- [ ] Windows snap layouts (if S2 succeeds).
- [ ] Definition of done (section 6) for each component.

### T3 – Appearance (`appearance.md`)
- [ ] `CPUI_SYSTEM_APPEARANCE`, `data-cpui-reduced-motion`, text scale, system font fallback and
      the system accent policy in the core library.
- [ ] Rust readers: XDG portal `org.freedesktop.appearance` → GSettings fallback (order and keys
      from `adw-settings-impl-portal.c` / `-gsettings.c`), KDE, macOS, Windows; change events.
- [ ] Window-manager settings reader (button layout, titlebar actions, double-click time, drag
      threshold) for T1 / T2.
- [ ] `TauriSystemAppearance` wired into `provideTauriBridge()`.

### T4 – Global menu (`global-menu.md`)
- [ ] `CPUI_MENU_BAR_PRESENTER`, `CpuiMenuBar` model and `CpuiMenuItem.activate()` in the core library.
- [ ] Serializer: `CpuiMenuBar` → plain menu model (ids, labels, mnemonics, accelerators, kinds,
      check state, enabled, sections, submenus); live diff on signal changes.
- [ ] GTK accelerator → Tauri accelerator conversion (`<Primary>` → `CmdOrCtrl`).
- [ ] macOS presenter on `@tauri-apps/api/menu`: app menu, Edit menu with predefined items,
      Window and Help menus, role mapping.
- [ ] Linux presenter: DBusMenu exporter (`zbus`); registration with KDE Plasma
      (`org_kde_kwin_appmenu` on Wayland, `_KDE_NET_WM_APPMENU_*` on X11) and with
      `com.canonical.AppMenu.Registrar`; `appmenu-gtk-module` handling; host detection; fallback
      to the in-window bar when the host goes away.
- [ ] Shortcut de-duplication between native accelerators and `CpuiShortcutRegistry`.

### T5 – Hardening and documentation
- [ ] Manual platform matrix (`testing.md`) passed and recorded.
- [ ] Storybook pages for the `ui` components with the fake backend (platform, decoration
      layout, maximized, backdrop, RTL).
- [ ] `cpui-tauri-bridge` README: setup (Cargo, capabilities, window config per OS, plugin
      registration), the providers, browser fallback.
- [ ] NOTICE updated for new Rust and npm dependencies.

## 6. Definition of done

CLAUDE.md §11 applies to the `ui` components unchanged. For `src` services and Rust code:

- [ ] Works in Tauri on every platform in the matrix, and degrades to plain web behaviour outside Tauri.
- [ ] Unit tests (Vitest with mocked IPC; `cargo test` for parsers and mappings).
- [ ] Every Rust command is permissioned, documented, and states why lower layers were not enough.
- [ ] Ported code carries the derived-from notice (CLAUDE.md §3); no GLib / GObject *design* is
      reimplemented (CLAUDE.md §13's intent): Rust reads settings and returns plain data.
- [ ] No mobile code.
- [ ] Strings localised with `$localize` (`@@cpui.window.*`).
- [ ] SSR-safe (CLAUDE.md §7): no IPC or window access outside `afterNextRender` / browser checks.

## 7. Decisions

| # | Decision | Status |
|---|---|---|
| D1 | A second package, `cpui-tauri-bridge`, beside `commonpoint-health-coreui` (CLAUDE.md §2 "one library package"); the core library stays Tauri-free | accepted (maintainer, 2026-11-27) |
| D2 | Bridge entry points: `cpui-tauri-bridge/ui` holds the new Adwaita-styled components, `cpui-tauri-bridge` (`src/`) everything else. Supersedes the first draft's core `commonpoint-health-coreui/window` entry point | accepted (maintainer, 2026-11-27) |
| D3 | Runtime dependencies: `@tauri-apps/api` (peer, bridge only); `tauri-plugin-window-state`; Rust crates `zbus`, `wayland-client` + `wayland-protocols-plasma`, `x11rb`, `objc2`/`objc2-app-kit`, `windows` (each scoped by `cfg(target_os)`), licences checked for NOTICE | accepted (maintainer, 2026-11-27) |
| D4 | Native (non-Wasm) Rust in `crates/` for the Tauri plugin (CLAUDE.md §13 covers only Wasm) | accepted (maintainer, 2026-11-27) |
| D5 | Backdrop state: libadwaita's `:backdrop` rules come back as `[data-cpui-backdrop]` rules for header bars and window controls | accepted (maintainer, 2026-11-27) |
| D6 | Native decorations off everywhere, reimplemented in the webview and the plugin; macOS keeps its native close / minimize / zoom buttons | accepted (maintainer, 2026-11-27) |
| D7 | Linux chrome: undecorated, transparent window; `CpuiWindow` draws shadow, rounded corners and resize zones; the plugin sets the input shape (spike S1, Option A) | accepted (maintainer, 2026-11-27) |
| D8 | Linux global menu: own DBusMenu exporter registered with KDE Plasma (`org_kde_kwin_appmenu` on Wayland, window properties on X11) (spike S3, Option A), and with `com.canonical.AppMenu.Registrar`; `appmenu-gtk-module` supported (Q8, `global-menu.md`) | accepted (maintainer, 2026-11-27) |
| D9 | System accent: the exact system colour, moved lighter or darker in OKLab lightness, whichever is the smaller change that reaches AA | accepted (maintainer, 2026-11-27); details in `appearance.md` |
| D10 | Window controls on Windows and Linux are Adwaita-styled (round image buttons), not Windows-style caption buttons (Q2) | accepted (maintainer, 2026-11-27) |
| D11 | System text scaling is applied; the bundled fonts (Adwaita Sans / Mono, OpenDyslexic) stay in use, with the system's chosen fonts only as fallback for missing glyphs (Q5) | accepted (maintainer, 2026-11-27) |
| – | Mobile not supported; no mobile code or stubs | accepted (maintainer, 2026-11-27) |
| – | Not on the roadmap; tracked in this folder only | accepted (maintainer, 2026-11-27) |

## 8. Open questions for the maintainer

- **Q7** CI runners: left open until development starts.

Answered (2026-11-27): Q1 no `StatusNotifierItem`; Q2 Adwaita-styled controls (D10); Q3 exact
system accent with an AA adjustment (D9); Q4 the maintainer adds the missing icons (done, 2026-11-27); Q5 system text
scaling with our fonts (D11); Q6 not on the roadmap; Q8 AppMenu registrar and
`appmenu-gtk-module` supported (D8).

## 9. Risks

| Risk | Effect | Mitigation |
|---|---|---|
| Transparent undecorated windows on WebKitGTK are slow, flicker, or lose transparency without a compositor (X11) | Linux frame looks wrong or resizes badly | spike S5 early; on X11 without compositing, drop shadow and radius (square frame, 1 px border) |
| The transparent shadow margin is part of the window | clicks in the shadow miss the window below; tiling and saved sizes are off by the margin | input shape from the plugin; `_GTK_FRAME_EXTENTS` (X11) and frame-extent handling on Wayland; margins removed when maximized / tiled; saved sizes corrected |
| Snap layouts need hit-testing over a child webview HWND | no snap flyout on Windows 11 | S2; fallback: Win+Z still works, document it |
| `appmenu-gtk-module` registers every GTK toplevel itself, including ours | two registrations for one window: an empty menu, or the in-window bar and the global menu both showing | detect the module in the process and hand it the menu instead of registering ourselves (`global-menu.md`) |
| The KDE Wayland appmenu protocol needs the window's `wl_surface` and a client on the same display connection | no global menu on Plasma Wayland | get the surface from the GTK window through the plugin; fallback is the in-window bar, never both or neither |
| Native accelerators and in-page shortcut handlers both fire | duplicate actions | T4 de-duplication rule; tests on macOS where the webview sees key events first |
| Tauri / WebKitGTK API churn (Tauri 2.x, GTK3 → GTK4 port of WebKitGTK) | shims break | keep shims small, behind `cfg`, with unit-tested pure parsing separate from FFI |
| Webview media queries disagree with the shim | flash of wrong scheme at start | read settings in Rust before the window is shown (`visible: false` until first appearance is applied) |
