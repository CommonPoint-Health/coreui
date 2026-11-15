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

Global stylesheet:

```scss
@use 'adwaita-clinical/styles' as adw with ($accent: 'teal');
@include adw.core;
```

Fonts (Adwaita Sans, Adwaita Mono, OpenDyslexic) ship as WOFF2 in the
package's `fonts/` folder. Copy them into the app with an `assets` entry in
`angular.json`:

```json
{ "glob": "**/*.woff2", "input": "node_modules/adwaita-clinical/fonts", "output": "assets/adwaita-clinical/fonts" }
```

They are served from `/assets/adwaita-clinical/fonts` by default. If you serve
them elsewhere, set `$font-path` in the `@use … with (…)` above. Nothing is
loaded from a CDN.

Translations: the library's strings use `$localize` (import
`@angular/localize/init` in the app). Catalogues for Terra's 19 locales ship
as XLIFF 2.0 in the package's `i18n/` folder (`messages.<locale>.xlf`); merge
their units into the app's own translation files, or list them under the
locale's `translation` files in `angular.json`. Untranslated units have no
target and fall back to English. Library developers: `npm run i18n` updates
the catalogue after adding a string (decision 0009).

Providers:

```ts
bootstrapApplication(App, { providers: [provideAdwaitaClinical()] });
```

## License

LGPL-3.0-or-later ([LICENSE](LICENSE), with the GPL-3.0 text in `COPYING`).
Third-party notices are in [NOTICE](NOTICE).
