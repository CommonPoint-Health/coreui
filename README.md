# CommonPoint Health CoreUI

An Angular UI toolkit with GNOME Adwaita's look and behaviour, plus clinical and
data-heavy components modelled on Cerner's Terra UI, for CommonPoint web apps.

CommonPoint Health CoreUI is Adwaita-styled. It is not an official GNOME or Adwaita
product.

- **Phase 1:** libadwaita's stylesheet and widgets as Angular components.
- **Phase 2a:** web framework parity, bug fixes and quality of life.
- **Phase 2b:** icon refinement.
- **Phase 3:** documentation (Storybook as the user-facing docs).
- **Phase 4:** clinical UI: clinical, form and data components built only from
  the general widgets.
- **Phase 5:** graphing and charts.

See [docs/spec/roadmap.md](docs/spec/roadmap.md) for the order and the spec of
each phase.

Contributors: read [CLAUDE.md](CLAUDE.md), then
[docs/spec/widget-inventory.md](docs/spec/widget-inventory.md) and
[docs/status.md](docs/status.md).

The package is not published to a registry. Apps consume it from this
repository or a local build.

## Using it in an app

### Install

Build the library and add the build to the app as a local dependency:

```bash
npm run build
```

```bash
npm install /path/to/commonpoint-health-coreui-web/dist/commonpoint-health-coreui
```

Peer dependencies the app must have: `@angular/core`, `@angular/common`,
`@angular/forms`, `@angular/cdk`, `@angular/localize` (all 22.2 or later),
`date-fns` 4 and `@date-fns/tz` 1. `@angular/router` is optional; it is only
needed when navigation or view-stack pages use `link` (decision 0016).

### Components

Each component group is its own entry point; import the standalone
components from it:

```ts
import { CpuiButton } from 'commonpoint-health-coreui/button';
import { CpuiActionRow, CpuiBoxedList } from 'commonpoint-health-coreui/list';
```

Every entry point also has CDK component harnesses under `<entry>/testing`
(e.g. `commonpoint-health-coreui/button/testing`). The Storybook (`npm run storybook`)
documents each component's inputs, outputs and variants.

### Styles

Global stylesheet:

```scss
@use 'commonpoint-health-coreui/styles' as cpui with ($accent: 'teal');
@include cpui.core;
```

The generated font binaries are not committed. Before building the library,
generate them locally:

```bash
npm run fonts  # requires the font sources under CPUI_REFERENCE_DIR (or reference/)
npm run icons  # builds from icons/
npm run build
```

Fonts (Adwaita Sans, Adwaita Mono, OpenDyslexic) and the icon font
(`CommonPointHealthCoreUIIcons.woff2`, used by `<cpui-icon>`) ship as WOFF2 in the
package's `fonts/` folder. Copy them into the app with an `assets` entry in
`angular.json`:

```json
{ "glob": "**/*.woff2", "input": "node_modules/commonpoint-health-coreui/fonts", "output": "assets/commonpoint-health-coreui/fonts" }
```

They are served from `/assets/commonpoint-health-coreui/fonts` by default. If you serve
them elsewhere, set `$font-path` in the `@use … with (…)` above. Nothing is
loaded from a CDN.

### Brand

An organisation's colours and typeface go in the same `with (…)`
(decision 0052):

```scss
@use 'commonpoint-health-coreui/styles' as cpui with (
  $brand-colors: ('navy': #1f3a5f, 'sun': #f2b705),
  $brand-font-family: 'Acme Sans',
  $brand-font-faces: (
    (file: 'AcmeSans-Variable.woff2', weight: 100 900, style: normal),
    (file: 'AcmeSans-Italic.woff2', weight: 100 900, style: italic),
  ),
  $brand-font-path: '/assets/brand/fonts',
  $brand-contextual: ('success': #1e7d46, 'danger': #b3261e),
);
@include cpui.core;
```

Each brand colour gives:

| | |
|---|---|
| `.brand-<name>-bg` | background = `--cpui-brand-<name>-bg-color`, text = white or dark, whichever reaches 4.5:1 |
| `.brand-<name>-fg-light` / `.brand-<name>-fg-dark` | `color` = the matching property below |
| `--cpui-brand-<name>-bg-color` | the colour as a fill |
| `--cpui-brand-<name>-fg-light` | the colour as text and icons on light backgrounds (window, view, card, dialog, popover, sidebar) |
| `--cpui-brand-<name>-fg-dark` | the same on dark backgrounds |

Each value is the brand colour changed as little as possible (distance in
OKLab) to reach WCAG AA: darkened or lightened, whichever changes it less, and
darkened when both change it equally. A colour that already passes is kept.
Brand colours are also accent presets (`$accent: 'navy'`, `AccentService`),
where the accent's own `$accent-aa-policy` applies.

`$brand-contextual` takes `success`, `warning`, `error` (or its alias `danger`)
and `destructive`. They get the same classes and properties under the name you
give, and replace libadwaita's semantic colours that the widgets use
(`--<ctx>-bg-color`, `--<ctx>-fg-color`, and `--<ctx>-color` = fg-light in the
light scheme, fg-dark in the dark one); `danger` sets the `error` colours.
Contextual colours are not accent presets.

`$brand-font-family` replaces Adwaita Sans as the document font, with the OS
fonts as fallbacks. `$brand-font-faces` emits `@font-face` rules for files the
app serves from `$brand-font-path` (`.woff2`, `.woff`, `.ttf`, `.otf`); leave it
out if the app loads the font another way. Adwaita Mono stays the monospace
font and OpenDyslexic stays the user's reading-font choice; neither can be
replaced. Set `documentFontName` on `<cpui-appearance-settings>` so the font row
shows your typeface's name.

### Motion

Animations are CSS transitions and animations. libadwaita's easings and
springs are available as CSS easing values from the same Sass module:

```scss
@use 'sass:map';
@use 'commonpoint-health-coreui/styles' as cpui;

.panel {
  // Any CpuiEasing, by name in kebab case (cpui.$easing-names lists them).
  transition: translate 250ms cpui.easing('ease-out-cubic');
}

// A spring (damping ratio, stiffness, mass = 1): a linear() easing and its settle time.
$spring: cpui.spring(0.8, 400);
.sheet { animation: slide-in map.get($spring, duration) map.get($spring, easing); }
```

Wrap them in `@include cpui.motion { … }` so they stop under
`prefers-reduced-motion`. For an animation that script has to start, put the
easing in a custom property (`--panel-easing: #{cpui.easing('ease-out-cubic')}`),
read it with `getComputedStyle()` and pass it to `element.animate()`. There is
no JavaScript animation class (decision 0032).

### Breakpoints

Templates and styles share libadwaita's condition syntax (`max-width: 550sp`,
`min-width: 400px and max-aspect-ratio: 4/3`; units px, pt, sp) and two names,
`small` (`max-width: 400sp`) and `medium` (`max-width: 550sp`), exported as
`CPUI_BREAKPOINTS` (decision 0039).

```html
<cpui-sidebar *cpuiBreakpoint="'medium'; else wide" />   <!-- the window -->
<cpui-breakpoint-bin>
  <p *cpuiBreakpoint="'max-width: 300px'">…</p>        <!-- the bin -->
</cpui-breakpoint-bin>
```

```scss
@use 'commonpoint-health-coreui/styles' as cpui;

.toolbar { @include cpui.breakpoint(medium) { … } }               // @media (max-width: 34.375em)
.vitals { @include cpui.breakpoint(small, $in: bin) { … } }       // @container cpui-breakpoint-bin (max-width: 25rem)
```

In templates only one breakpoint applies at a time, per window and per bin:
the last matching one, as in libadwaita. In styles every matching block
applies, so write ranges where only one should, or style on the bin's
`[data-cpui-breakpoint]` attribute. Inside a bin, styles can only follow its
width: the bin is an inline-size container.

### Drag and drop

Widgets never change your data when something is dragged: they emit a request
and your app applies it, as for every other change (decision 0040).

- **Moving items** (CDK drag-drop): tabs within a tab bar (`pageReordered`) and
  between tab bars on the page (`pageTransferred` on the source view); column
  view rows (`reorderableRows`, `rowReordered`) and columns
  (`reorderableColumns`, `columnsReordered` with the new `order`).
- **Dropping content** (HTML drag and drop): `[cpuiDropTarget]="['text/plain', 'Files']"`
  from the root entry point works on any element, list rows included, and
  emits `dropped` with the `DataTransfer`. `cpui-sidebar` takes `dropTypes` and
  emits `dropped` with the item index. A drag resting on a sidebar item or a tab
  for 500 ms opens it. Colour swatches can be dragged onto custom colours.
- The element under an accepted drag gets `[data-cpui-drop-active]`, which the
  library styles.

```html
<table cpui-column-view [dataSource]="rows" reorderableRows (rowReordered)="move($event)">…</table>
<cpui-sidebar [dropTypes]="['Files']" (dropped)="attach($event.index, $event.dataTransfer.files)">…</cpui-sidebar>
```

Every drag also has a keyboard path and a path without dragging, for WCAG
2.5.7:

- Tabs: Shift+arrows on the tab, or Ctrl+Shift+Page Up/Down in the view.
- Column view rows: Ctrl+Shift+Up/Down.
- Column headers: Ctrl+Shift+Left/Right; the resize handle takes the arrow keys.
- Colour swatches: the "Customize" menu.
- Without dragging: each widget's request methods (`reorderForward()`,
  `transferPage()`, `moveRow()`, `moveColumn()`) can be called from your own
  menu items. Put them in a context menu with `[cpuiContextMenu]` from
  `commonpoint-health-coreui/menu`.

### Translations

The library's strings use `$localize` (import
`@angular/localize/init` in the app). Catalogues for Terra's 19 locales ship
as XLIFF 2.0 in the package's `i18n/` folder (`messages.<locale>.xlf`); merge
their units into the app's own translation files, or list them under the
locale's `translation` files in `angular.json`. Untranslated units have no
target and fall back to English. Library developers: `npm run i18n` updates
the catalogue after adding a string (decision 0009).

### Providers and services

```ts
bootstrapApplication(App, { providers: [provideCommonPointHealthCoreUI()] });
```

`provideCommonPointHealthCoreUI()` restores the user's saved colour scheme, contrast,
accent, density and font before the first render. Its options set the app's
default colour scheme, contrast and accent (a choice the user saved takes
precedence), and replace the storage used for each preference (for example
to sync them to the user's server-side profile):

```ts
provideCommonPointHealthCoreUI({
  theme: {
    colorScheme: 'prefer-dark',             // default 'system': follow the OS
    contrast: 'system',
    storage: ProfileStorage,                // implements PreferenceStorage
  },
  accent: {
    initial: 'teal',                        // GNOME preset, 'system' or any colour
    presets: ['org-navy'],                  // the app's Sass $accent-presets
    presetLabels: { 'org-navy': 'Navy' },   // names shown in the settings
    defaultPreset: 'blue',                  // the preset the Sass $accent names
    storage: ProfileStorage,
  },
  density: { storage: ProfileStorage },
  font: { storage: ProfileStorage },
});
```

The root entry point `commonpoint-health-coreui` exports the services behind it:

| Service | What it does |
|---|---|
| `ThemeService` | colour scheme (`system` / `prefer-light` / `prefer-dark` / `light` / `dark`, as CpuiStyleManager) and contrast (`system` / `normal` / `more`); follows the OS live; saved through `THEME_STORAGE` |
| `AccentService` | accent at runtime: a GNOME preset, `system` (the OS accent through CSS `AccentColor`, where the browser has it) or any colour, made AA-safe as the Sass presets are; saved through `ACCENT_STORAGE` |
| `DensityService` | `regular` / `compact`, saved through `DENSITY_STORAGE` |
| `FontService` | `adwaita` / `opendyslexic`, saved through `FONT_STORAGE` |
| `BreakpointService`, `*cpuiBreakpoint` | libadwaita breakpoint conditions as signals and a structural directive |

Every `*_STORAGE` token defaults to localStorage (`LocalPreferenceStorage`).

### Appearance settings

`commonpoint-health-coreui/settings` has a ready-made settings group for the user:
colour scheme (System / Light / Dark), high contrast, accent colour, density
and font, each wired to its service, which applies and saves the choice.
Put it in a preferences page or dialog, or on a plain page:

```ts
import { CpuiAppearanceSettings } from 'commonpoint-health-coreui/settings';
```

```html
<cpui-preferences-page title="Preferences">
  <cpui-appearance-settings />
</cpui-preferences-page>

<!-- only some rows, in this order, with a few accents -->
<cpui-appearance-settings title="Display" [rows]="['color-scheme', 'accent', 'density']"
                         [accents]="['blue', 'teal', 'org-navy']" />
```

Inputs: `rows` (`color-scheme`, `contrast`, `accent`, `density`, `font`),
`accents`, `systemAccent` (offer System where supported; default true),
`title` (default "Appearance"), `description`, `separateRows`,
`documentFontName` (the name shown for the default font; set it to your
`$brand-font-family`). The test
harness is `CpuiAppearanceSettingsHarness` from
`commonpoint-health-coreui/settings/testing`.

## Developing the library

The upstream sources (libadwaita, GTK, Adwaita fonts, OpenDyslexic, Terra)
are not in this repository. Keep them in a local folder and point
`CPUI_REFERENCE_DIR` at it; the folder holds `libadwaita-main/`, `gtk-main/`,
`adwaita-fonts-main/`, `opendyslexic-0/` and the `terra-*-main/` trees.

```bash
export CPUI_REFERENCE_DIR=/path/to/upstream-sources
```

The tools that read them:

- `npm run tokens`: design values from libadwaita's stylesheet.
- `npm run fonts`: the bundled web fonts. This also accepts the folder as its
  first argument.
- `npm run i18n`: Terra translation seeds. Without the folder, seeding is
  skipped.

The icon font (`npm run icons`) reads only `icons/`. Unit tests (`npm test`,
`npm run test:tools`) don't need the folder. The font round-trip tests skip
when it is missing.

To try the widgets together, `npm run demo` serves the demo app
(`demo-base-app/`, port 4300): a page per widget group, an icon gallery and the
appearance, locale and direction controls. `npm run e2e:regressions` runs the
cross-browser regression tests (Chromium, WebKit, Firefox) against the
Storybook build; like the other Playwright suites it runs locally, not in CI.

## License

LGPL-3.0-or-later ([LICENSE](LICENSE)), except the icon set (`icons/`) and the
icon font built from it, which are adapted from GNOME's Adwaita icons and
licensed under [CC-BY-SA-3.0](https://creativecommons.org/licenses/by-sa/3.0/).
Third-party notices are in [NOTICE](NOTICE).
