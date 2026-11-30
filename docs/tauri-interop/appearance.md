# Appearance shims

Part of the [Tauri interop plan](README.md), milestone T3. Native readers for system settings
the webview does not expose or reports wrongly, and how they feed the existing services
(`ThemeService`, `AccentService`, decision 0019).

## Upstream sources

| File | Use it for |
|---|---|
| `libadwaita-main/src/adw-settings.c`, `adw-settings-impl.c` | which settings exist, how backends are chosen and override each other |
| `libadwaita-main/src/adw-settings-impl-portal.c` | portal keys, value decoding, the GNOME high-contrast fallback |
| `libadwaita-main/src/adw-settings-impl-gsettings.c` | GSettings schemas and keys when the portal is missing |
| `libadwaita-main/src/adw-settings-impl-macos.c` | `AppleInterfaceStyle`, `controlAccentColor`, `accessibilityDisplayShouldIncreaseContrast`, notifications |
| `libadwaita-main/src/adw-settings-impl-win32.c` | `UISettings` accent, colour scheme, high contrast, change token |
| `libadwaita-main/src/adw-style-manager.c` | how the values combine into dark / high-contrast / accent |
| `gtk-main/gdk/wayland/gdksettings-wayland.c` | the full GSettings → GTK setting table with defaults (L270–315) |

Ports of these files carry the derived-from line (CLAUDE.md §3) in Rust. The TypeScript side
lives in `cpui-tauri-bridge` (`src/lib/appearance/`).

## What is read

Backend order follows libadwaita: portal first, then GSettings where the app is not sandboxed,
then defaults. Each value is optional; a missing value means "let the webview's media query
decide".

| Setting | Linux | macOS | Windows | Used by |
|---|---|---|---|---|
| Colour scheme (`default` / `prefer-dark` / `prefer-light`) | portal `org.freedesktop.appearance color-scheme` → `org.gnome.desktop.interface color-scheme` | `AppleInterfaceStyle` | `UISettings` foreground colour (as libadwaita) | `ThemeService.systemColorScheme` |
| High contrast | portal `contrast` → `org.gnome.desktop.a11y.interface high-contrast` | `accessibilityDisplayShouldIncreaseContrast` | `AccessibilitySettings.HighContrast` | `ThemeService.systemHighContrast` |
| Reduced motion | portal `reduced-motion` → `org.gnome.desktop.interface enable-animations` | `accessibilityDisplayShouldReduceMotion` | `UISettings.AnimationsEnabled` | `data-cpui-reduced-motion` |
| Accent colour | portal `accent-color` (RGB) → `org.gnome.desktop.interface accent-color` (named, resolved to libadwaita's RGB); KDE `kdeglobals` `AccentColor` | `NSColor.controlAccentColor` | `UISettings` `UIColorType_Accent` | `AccentService` `'system'` (D9) |
| Text scaling | portal / GSettings `org.gnome.desktop.interface text-scaling-factor`; KDE `kdeglobals` `[KScreen] ScaleFactor` is display scaling, not text, so not used | – (no system text-size setting for macOS apps) | `UISettings.TextScaleFactor` | `--cpui-text-scale`, root `font-size` (D11) |
| Button layout | `org.gnome.desktop.wm.preferences button-layout`; KDE `kwinrc` `ButtonsOnLeft` / `ButtonsOnRight` | fixed | fixed | `CpuiWindowControls` |
| Titlebar actions | `action-{double,middle,right}-click-titlebar`; KDE `kwinrc` | `AppleActionOnDoubleClick` | fixed | `CpuiWindowHandle` |
| Double-click time, drag threshold | `org.gnome.desktop.peripherals.mouse` | `NSEvent.doubleClickInterval` | `GetDoubleClickTime`, `SM_CXDRAG` | `CpuiWindowHandle` |
| Document / monospace font names | `document-font-name`, `monospace-font-name`; KDE `kdeglobals` `font`, `fixed` | `NSFont.systemFont` / `monospacedSystemFont` family | `SystemParametersInfo(SPI_GETNONCLIENTMETRICS)` message font | fallback only (D11) |

Not read: GTK theme name, icon theme, cursor theme, sound settings — the library has its own
theme and icon set.

Reads are whitelisted: the plugin exposes `get_appearance` / `get_window_manager_settings`
returning typed structs, not a generic "read any GSettings key" command.

## Text scaling and fonts (D11)

- **Scaling is applied.** The library's text sizes are in `rem` (`$document-font-size` is
  11/12 rem, `_typography.scss`), so `ThemeService` sets `font-size: calc(100% * var(--cpui-text-scale))`
  on `:root`. Starting from `100%` keeps the webview's own default and the user's browser
  zoom; the factor multiplies them. Everything sized in `rem` grows with the text, which is what
  GTK does when `text-scaling-factor` grows widget content. Pixel sizes CLAUDE.md §6.1 keeps in px
  (borders, radii, icons) do not change.
- The factor is clamped to GNOME's range (0.5–3.0). Components must already survive 200 % text
  (WCAG 1.4.4); T5 checks 1.25, 1.5 and 2.0 on the platform matrix.
- Windows applies `TextScaleFactor` to WebView2 content on its own in some configurations
  (review item 3); the bridge then reports 1.0 so the scale is not applied twice.
- **Fonts stay ours.** Adwaita Sans, Adwaita Mono and OpenDyslexic (the user's `FontService`
  choice) stay first in the stacks. The system font names go into `--cpui-system-document-font` /
  `--cpui-system-monospace-font`, which `_typography.scss` places after the bundled fonts and before
  the generic fallbacks, so they are used only for characters our fonts lack (Arabic, CJK …).
  The font size in a GNOME font name (`Adwaita Sans 11`) is ignored; size comes from scaling.

## Change events

- Linux: the portal's `SettingChanged` signal; GSettings `changed` signals (through `gio`, which
  Tauri's GTK3 stack already links). KDE `kwinrc` changes arrive as the portal's
  `org.kde.kdeglobals` / `org.kde.kwin` namespaces where available.
- macOS: `NSDistributedNotificationCenter` `AppleInterfaceThemeChangedNotification`,
  `AppleColorPreferencesChangedNotification`, `NSWorkspaceAccessibilityDisplayOptionsDidChangeNotification`.
- Windows: `UISettings.ColorValuesChanged`, `WM_SETTINGCHANGE`.

The plugin emits one `cpui-tauri-bridge://appearance-changed` event with the full struct; the
bridge updates its signals.

## Core hook: `CPUI_SYSTEM_APPEARANCE`

```ts
export interface CpuiSystemAppearance {
  readonly colorScheme: Signal<SystemColorScheme | null>; // null = use the media query
  readonly highContrast: Signal<boolean | null>;
  readonly reducedMotion: Signal<boolean | null>;
  readonly accentColor: Signal<string | null>;            // CSS colour, or null
  readonly textScale: Signal<number | null>;              // 1 = no scaling (D11)
  readonly documentFont: Signal<string | null>;           // family name, fallback only
  readonly monospaceFont: Signal<string | null>;
}
```

- `ThemeService` prefers a non-null source value over `BreakpointObserver`. Because the generated
  tokens switch on the media query unless `data-cpui-color-scheme` / `data-cpui-contrast` is set, the
  service sets those attributes whenever a source supplies the value (not only when the app pins
  one). The user's saved choice still wins over the system (decision 0019).
- `data-cpui-reduced-motion="reduce|no-preference"`: the `motion` mixin learns the attribute, like
  `high-contrast` does for contrast (CLAUDE.md §6.3). Set only when a source supplies the value.
- `AccentService`'s `'system'` accent reads `accentColor()` when a source exists, instead of the
  `AccentColor` probe, and re-applies on change instead of on window focus.

## System accent and contrast (D9)

The system accent is used as the exact colour the OS reports, not snapped to the nearest GNOME
preset. It is adjusted only as far as AA needs, in whichever direction disturbs it least:

1. Start from the reported colour in OKLab. Hue and chroma stay as they are.
2. For each pair the accent takes part in, find the smallest lightness change that reaches the
   required ratio (4.5:1 for text, 3:1 for non-text UI, CLAUDE.md §6.5), searching both darker
   and lighter:
   - the accent fill (`--accent-bg-color`) against its text (`--accent-fg-color`);
   - the accent as text / icon colour (`--accent-color`) against the window and view
     backgrounds, separately for light and dark schemes and for high contrast.
3. Take the direction with the smaller |ΔL|; on a tie, the one that keeps the fill's lightness
   closer to the reported colour's. If only one direction can reach the ratio, take it.
4. Lightening a fill until it passes against white text is not possible; when the lighter
   direction is the smaller change for a fill, `--accent-fg-color` becomes the dark foreground
   (as libadwaita's light accents would need) and the ratio is checked against that. Review
   item 1 confirms this is acceptable visually; otherwise fills only darken.

This is a new policy in `AccentService` (`'least-change'`), used for the system accent. App presets
and runtime colours keep `$accent-aa-policy` as configured (`darken-fill` by default). The build-time
check is unaffected: the system colour is only known at run time.

On Linux the portal reports an RGB value even when the user picked a named GNOME accent; it is
used as given.

## Start-up without a flash

The window is created with `visible: false`. The plugin reads appearance in its `setup` hook and
injects it as an initialization script (`window.__CPUI_APPEARANCE__`) so `ThemeService` applies the
right scheme before first paint; `CpuiWindow` calls `show()` after the first render.

## Review questions (T0)

1. D9 step 4: is a dark foreground on a lightened system-accent fill acceptable, or should fills
   only darken (and only `--accent-color` use the two-way search)?
2. Does KDE's portal expose `kdeglobals` accent, fonts and `kwinrc` button layout, or must the
   plugin read the files (and watch them)?
3. Does WebView2 or WebKitGTK already scale text by the system factor (Windows "Text size",
   GNOME `text-scaling-factor` via `gtk-xft-dpi`)? If so, the bridge must not scale again.

## Spike S4 (T0)

For each webview, record what the media queries and `AccentColor` report while flipping each
system setting, to know which shims are needed and which are only for consistency:

| | WebKitGTK (GNOME, KDE) | WKWebView | WebView2 |
|---|---|---|---|
| `prefers-color-scheme` follows the system | ? (expected: only with a `-dark` GTK theme or `gtk-application-prefer-dark-theme`, not the portal) | ? (expected: yes) | ? (expected: yes) |
| `prefers-contrast: more` | ? | ? | ? (expected: `forced-colors` instead) |
| `prefers-reduced-motion` | ? | ? | ? |
| `AccentColor` | ? (expected: unsupported) | ? | ? |
| live updates without reload | ? | ? | ? |
