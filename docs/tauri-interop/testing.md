# Testing

Part of the [Tauri interop plan](README.md). CLAUDE.md §10 applies to the components in
`cpui-tauri-bridge/ui`; this adds what the bridge and the Rust plugin need.

## Automated (CI)

| Layer | Tool | What |
|---|---|---|
| `cpui-tauri-bridge/ui` components | Vitest + harnesses | `CpuiWindowControls` layout parsing (every GTK layout string form, RTL), button visibility per state, labels; `CpuiWindowHandle` threshold, ignored targets, click counts → actions; `CpuiWindow` context, state attributes, resize zones, frame extents. All against the fake backend |
| `cpui-tauri-bridge` services | Vitest + `@tauri-apps/api/mocks` (`mockIPC`, `mockWindows`) | backend maps events to signals; close / quit veto; appearance source → `ThemeService` attributes; menu serializer and diff; accelerator conversion; browser fallback when `isTauri()` is false |
| Core hooks | Vitest (core library) | `CPUI_SYSTEM_APPEARANCE`, `data-cpui-reduced-motion`, the D9 accent search (both directions, ties, one-sided cases, every scheme), `CPUI_MENU_BAR_PRESENTER`, `CpuiMenuItem.activate()`, split-view title buttons |
| Rust plugin | `cargo test` | pure functions only, kept separate from FFI: portal / GSettings value decoding, `kwinrc` / `kdeglobals` parsing, titlebar-action mapping, frame-extent and input-shape geometry, DBusMenu layout serialization and patches, accelerator conversion (shared vectors with the TS tests) |
| Rust hygiene | `cargo fmt --check`, `cargo clippy -- -D warnings` | – |
| Stories | Storybook test runner | window widget stories in every mode (CLAUDE.md §10) |

Per the project rule, Playwright suites stay local and are not run in CI. CI runners for the
Rust side are to be decided (Q7); until then these run locally through `npm run` scripts.

## Storybook

`cpui-tauri-bridge/ui` stories use the fake backend with toolbar-free args: platform,
decoration layout, maximized, fullscreen, backdrop, tiled edges, deletable / resizable. A story
shows a full window (`cpui-window` > toolbar view > header bar) and a split-view window to check
title-button placement. Visual baselines, text-spacing and axe runs as for every component.

## Manual platform matrix (T5)

Run `npm run tauri:dev` (`demo-tauri-app/`) and tick each cell. Record the date, OS version,
Tauri version and webview version in this file when signing off.

| Check | GNOME Wayland | Plasma Wayland | Plasma X11 | Xfce X11 + AppMenu | X11 + `appmenu-gtk-module` | X11 without compositor | macOS | Windows 11 | Windows 10 |
|---|---|---|---|---|---|---|---|---|---|
| Controls follow the OS button layout, live | | | | | | | n/a (native) | | |
| Shadow, rounded corners; clicks in the shadow reach the window below | | | | | | n/a (square frame) | n/a | | |
| Tiling and snapping align to the content, not the shadow | | | | | | | | | |
| Drag to move; buttons in the header bar still click | | | | | | | | | |
| Double / middle / right click follow OS settings | | | | | | | | | |
| Resize from all edges and corners | | | | | | | | | |
| Maximize / restore / tile; corners and shadow update | | | | | | | | | |
| Window menu (pointer and Alt+Space) | | | | | | | n/a | | |
| Snap layouts flyout on maximize hover | n/a | n/a | n/a | n/a | n/a | n/a | n/a | | n/a |
| Backdrop styling on focus loss | | | | | | | | | |
| Fullscreen enter / leave; header bar reveal | | | | | | | | | |
| Close veto and quit veto | | | | | | | | | |
| Size and position restored after restart | | | | | | | | | |
| Colour scheme, contrast, reduced motion, accent follow the OS live | | | | | | | | | |
| System text scaling at 1.25 / 1.5 / 2.0, bundled fonts kept (D11) | | | | | | | n/a | | |
| Exact system accent; adjusted only where AA fails (D9) | | | | | | | | | |
| No wrong-scheme flash at start | | | | | | | | | |
| Global menu shown, in-window bar hidden | n/a | | | | | n/a | | n/a | n/a |
| Global menu: check / radio / disabled / submenu updates live | n/a | | | | | n/a | | n/a | n/a |
| Accelerators fire once | | | | | | | | | |
| In-window bar returns when the global menu applet is removed | n/a | | | | | n/a | n/a | n/a | n/a |
| Screen reader names for controls (Orca / VoiceOver / Narrator) | | | | | | | | | |
| Forced colours / high contrast themes | | | | | | | | | |
| RTL (Arabic locale): controls mirror | | | | | | | | | |
| Same build in a browser: no controls, menu bar inline, no errors | | | | | | | | | |

`tauri-driver` (WebDriver) runs on Linux and Windows only; if automated end-to-end checks are
added later they stay local, like the Playwright suites.
