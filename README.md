# Adwaita Clinical

An Angular UI toolkit with GNOME Adwaita's look and behaviour, plus clinical and
data-heavy components modelled on Cerner's Terra UI, for CommonPoint web apps.

Adwaita Clinical is Adwaita-styled. It is not an official GNOME or Adwaita
product.

- **Phase 1:** libadwaita's stylesheet and widgets as Angular components.
- **Phase 2:** clinical, form and data components built only from Phase 1 widgets.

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
npm install /path/to/adwaita-clinical-web/dist/adwaita-clinical
```

Peer dependencies the app must have: `@angular/core`, `@angular/common`,
`@angular/forms`, `@angular/cdk`, `@angular/localize` (all 22.2 or later),
`date-fns` 4 and `@date-fns/tz` 1. `@angular/router` is optional; it is only
needed when navigation or view-stack pages use `link` (decision 0016).

### Components

Each component group is its own entry point; import the standalone
components from it:

```ts
import { AdwButton } from 'adwaita-clinical/button';
import { AdwActionRow, AdwBoxedList } from 'adwaita-clinical/list';
```

Every entry point also has CDK component harnesses under `<entry>/testing`
(e.g. `adwaita-clinical/button/testing`). The Storybook (`npm run storybook`)
documents each component's inputs, outputs and variants.

### Styles

Global stylesheet:

```scss
@use 'adwaita-clinical/styles' as adw with ($accent: 'teal');
@include adw.core;
```

Fonts (Adwaita Sans, Adwaita Mono, OpenDyslexic) and the icon font
(`AdwaitaClinicalIcons.woff2`, used by `<adw-icon>`) ship as WOFF2 in the
package's `fonts/` folder. Copy them into the app with an `assets` entry in
`angular.json`:

```json
{ "glob": "**/*.woff2", "input": "node_modules/adwaita-clinical/fonts", "output": "assets/adwaita-clinical/fonts" }
```

They are served from `/assets/adwaita-clinical/fonts` by default. If you serve
them elsewhere, set `$font-path` in the `@use … with (…)` above. Nothing is
loaded from a CDN.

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
bootstrapApplication(App, { providers: [provideAdwaitaClinical()] });
```

`provideAdwaitaClinical()` restores the user's saved density and font before
the first render. Its options pin the colour scheme or contrast, set the
startup accent, and replace the storage used for preferences (for example to
sync them to the user's server-side profile):

```ts
provideAdwaitaClinical({
  theme: { colorScheme: 'light' },          // default: follow the OS
  accent: { initial: 'teal' },              // GNOME preset or any colour
  density: { storage: ProfileStorage },     // implements PreferenceStorage
  font: { storage: ProfileStorage },
});
```

The root entry point `adwaita-clinical` exports the services behind it:

| Service | What it does |
|---|---|
| `ThemeService` | colour scheme (`system` / `light` / `dark`) and contrast (`system` / `normal` / `more`) |
| `AccentService` | accent at runtime: a GNOME preset or any colour, made AA-safe as the Sass presets are |
| `DensityService` | `regular` / `compact`, saved through `DENSITY_STORAGE` (localStorage by default) |
| `FontService` | `adwaita` / `opendyslexic`, saved through `FONT_STORAGE` (localStorage by default) |
| `BreakpointService`, `*adwBreakpoint` | libadwaita breakpoint conditions as signals and a structural directive |

## Developing the library

The upstream sources (libadwaita, GTK, Adwaita fonts, OpenDyslexic, Terra)
are not in this repository. Keep them in a local folder and point
`AC_REFERENCE_DIR` at it; the folder holds `libadwaita-main/`, `gtk-main/`,
`adwaita-fonts-main/`, `opendyslexic-0/` and the `terra-*-main/` trees.

```bash
export AC_REFERENCE_DIR=/path/to/upstream-sources
```

The tools that read them:

- `npm run tokens`: design values from libadwaita's stylesheet.
- `npm run fonts`: the bundled web fonts. This also accepts the folder as its
  first argument.
- `npm run i18n`: Terra translation seeds. Without the folder, seeding is
  skipped.
- `npm run gtk-reference:build` and `npm run gtk-reference:capture`: the GTK
  reference screenshots (`containers/gtk-reference/`).

The icon font (`npm run icons`) reads only `icons/`. Unit tests (`npm test`,
`npm run test:tools`) don't need the folder. The font round-trip tests skip
when it is missing.

## License

LGPL-3.0-or-later ([LICENSE](LICENSE)).
Third-party notices are in [NOTICE](NOTICE).
