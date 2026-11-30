# Window chrome

Part of the [Tauri interop plan](README.md), milestone T2. Three components in
`cpui-tauri-bridge/ui` (`projects/cpui-tauri-bridge/ui/src/lib/`), driven by `WINDOW_BACKEND`
(`window-management.md`), and the per-OS setup that replaces native decorations (D6, D7).

## Upstream sources

| File | Use it for |
|---|---|
| `gtk-main/gtk/gtkwindowcontrols.c` | decoration-layout parsing (`icon,menu:minimize,maximize,close`), which buttons show (deletable, resizable, maximized), accessible names (`Minimize`, `Maximize`, `Close` and their descriptions), `empty` state |
| `gtk-main/gtk/gtkwindowhandle.c` | press / drag / release gesture, drag threshold, titlebar actions, window menu |
| `gtk-main/gtk/gtkheaderbar.c` | where the start and end controls go, `decoration-layout` per header bar |
| `gtk-main/gtk/gtkwindow.c` | resize border size, edge / corner hit areas, input region for client-side decorations |
| `libadwaita-main/src/adw-header-bar.c` | title buttons hidden per split-view pane (`show-start-title-buttons` / `show-end-title-buttons` logic) |
| `libadwaita-main/src/stylesheet/widgets/_header-bar.scss` | `windowcontrols` (L175–206), `headerbar:backdrop` (L41–60, L135–142) |
| `libadwaita-main/src/stylesheet/widgets/_window.scss` | `window.csd` radius and shadow, `.tiled*`, `.maximized`, `.fullscreen`, `:backdrop` |

## Components

### `CpuiWindowControls` – `cpui-window-controls`

Ports `GtkWindowControls`. Inputs: `side: 'start' | 'end'`, `decorationLayout` (overrides the
OS's). Renders the buttons for its side of the layout string:

| Token | Button | Shown when |
|---|---|---|
| `icon` | app icon (`.icon`, decorative unless it opens the window menu) | an icon is configured |
| `menu` | window menu button (`open-menu-symbolic`, accessible name "Window Menu") | the backend can show a window menu |
| `minimize` | `window-minimize-symbolic` (in the icon set since 2026-11-27, Q4) | not a dialog-like window |
| `maximize` | `window-maximize-symbolic` / `window-restore-symbolic` when maximized; name "Maximize" / "Restore" | resizable |
| `close` | `window-close-symbolic` | deletable |

- Native `<button>`s with `aria-label` and `title` (GTK's labels and descriptions, `$localize`
  IDs `@@cpui.window.minimize` …; seed from GTK's `po/`, decision 0050).
- Empty (no buttons on that side) → host gets `.empty` and `hidden`, as GTK sets `empty`.
- On macOS the component renders nothing: the native buttons stay (D6).
- RTL: start and end swap with the header bar, as in GTK.
- Adwaita style on every platform that draws them (Windows and Linux, D10): no Windows-style
  caption buttons.
- Styles: `_header-bar.scss` `windowcontrols` — 24 px min width, 5 px padding, round image
  background with hover / active fills, inset border under `high-contrast`, backdrop rules as
  `[data-cpui-backdrop]` (D5); `forced-colors` gives each button a `ButtonText` border. Target size
  stays ≥ 24 × 24 in compact.

### `CpuiWindowHandle` – `[cpuiWindowHandle]` directive

Ports `GtkWindowHandle`. Put on any element (header bars get it from `CpuiWindow`):

- Primary press + move past the drag threshold → `backend.startMove()`. Presses that start on
  interactive descendants (`button, a, input, select, textarea, [role=button], [contenteditable]`
  and anything marked `cpuiWindowHandleIgnore`) are ignored, as GTK's gesture is claimed by
  child widgets first.
- Double / middle / right click → the OS's titlebar action (`window-management.md`).
- Touch: long press opens the window menu (GTK's long-press gesture on touch).
- `cursor` stays default (GTK does not show a move cursor).

### `CpuiWindow` – `cpui-window`

The root of a desktop window's content (like `CpuiApplicationWindow` with a toolbar view inside).

- Provides `CPUI_HEADER_BAR_CONTEXT` with `startTitleButtons` / `endTitleButtons` templates
  holding `cpui-window-controls`, so every `CpuiHeaderBar` in the window gets controls without
  app code. Nested containers already pass these through (navigation pages do today); dialogs
  replace them with their close button, as in libadwaita.
- Puts `cpuiWindowHandle` on header bars (through the same context) so they drag the window.
- Sets `data-cpui-window-state="floating|maximized|fullscreen|tiled"`, `data-cpui-tiled-edges` where
  known, and `data-cpui-backdrop` on `<html>`.
- **Frame (Linux, D7).** While floating: `_window.scss` radius and shadow, drawn in a transparent
  margin around the content; eight resize zones (edges and corners, GTK's resize-border size)
  calling `backend.startResize()`. The zones overlap the shadow, as GTK's do. When maximized,
  tiled or fullscreen: no margin, no radius on the tiled edges, no zones on them. The plugin
  keeps the window's input shape to the content plus the resize zones, and publishes the margin
  as frame extents (`_GTK_FRAME_EXTENTS` on X11; the xdg-shell window geometry on Wayland) so the
  compositor snaps and tiles to the content, not the shadow.
- **Frame (Windows).** No margin: the DWM shadow and Windows 11 rounded corners are kept
  (`shadow: true`; they are composition effects, not decorations). Resize from Tauri's
  undecorated resize borders; `CpuiWindow` adds zones only if review item 2 shows they are missing.
- **macOS.** No frame. Reserves the traffic lights' width at the start of the first header bar
  and centres them vertically in it.
- In fullscreen the controls hide and the header bar reveals on pointer at the top edge,
  following what `gtkwindowcontrols.c` and `CpuiToolbarView` do (review item 3).
- Outside Tauri: renders its content only.

### Split views

Core hook: in `CpuiNavigationSplitView` and `CpuiOverlaySplitView`, the sidebar's header bars get
start buttons only and the content's get end buttons only, unless collapsed (then both, in the
visible pane), as `adw-header-bar.c` decides. Without this a two-pane window would show controls
in both panes.

## Per-OS setup

| | macOS | Windows | Linux |
|---|---|---|---|
| Window config | `decorations: true`, `titleBarStyle: 'Overlay'`, `hiddenTitle: true` | `decorations: false`, `shadow: true` | `decorations: false`, `transparent: true` |
| Controls | native traffic lights (D6), positioned with `trafficLightPosition` to sit in the header bar; updated on density change through a shim if Tauri has no runtime setter | drawn `cpui-window-controls` | drawn |
| Default layout | native | `:minimize,maximize,close` | the OS's (`button-layout`; GNOME default `appmenu:close`, KDE from `kwinrc`) |
| Resize | native | Tauri undecorated resize borders | `CpuiWindow` zones + plugin input shape |
| Shadow and corners | native | DWM | CSS in a transparent margin (D7) |
| Snap / tiling | native | Snap Layouts need S2 | compositor-provided; tiled state via shim |

The bridge's `openWindow()` and the README's setup section apply this config so apps do not
repeat it per window.

### Linux notes (D7)

- No compositor on X11 (no ARGB visual): no transparency, so `CpuiWindow` falls back to a square
  frame with a 1 px border and no shadow margin. The plugin reports whether the screen is
  composited.
- Spike S5 measures WebKitGTK cost with a transparent window early (resize, scroll, video).

### Spike S2 – Windows snap layouts

Windows 11 shows the snap flyout only when `WM_NCHITTEST` returns `HTMAXBUTTON`. The webview's
child HWND receives the mouse, so: the bridge reports the maximize button's rect (on layout and
resize, in physical pixels) to the plugin; the plugin subclasses the WebView2 parent / child
window proc and answers `HTMAXBUTTON` inside that rect, forwarding `WM_NCLBUTTONDOWN/UP` as a
click. Check hover / pressed visuals still come from our CSS. If it cannot be made reliable,
document Win+Z and ship without it.

## Review questions (T0)

1. Which `_header-bar.scss` backdrop rules come back under D5 (title dimming, control fills)?
2. Does Tauri 2 give undecorated windows resize borders on Windows 10 as well as 11?
3. Fullscreen: do GTK's window controls hide, and how does libadwaita reveal the header bar?
4. Should the app icon (`icon` token) come from the Tauri window icon or an input?
5. Does Tauri 2's macOS overlay title bar allow changing the traffic-light position at runtime?
6. Linux: does WebKitGTK paint a transparent background for the margin without extra setup
   (`webkit_web_view_set_background_color` with alpha 0)?
