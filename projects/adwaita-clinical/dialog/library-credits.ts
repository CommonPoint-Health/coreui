// SPDX-License-Identifier: LGPL-3.0-or-later
// The library's own credits for the about dialog (decision 0067). Kept in step with NOTICE by
// tools/notice.test.mjs: every NOTICE section is a `works` entry with the same name and licence.

/** A third-party work the library includes or derives from (a NOTICE section). */
export interface AdwCreditedWork {
  /** Its name, as NOTICE heads its section. */
  readonly name: string;
  /** Its licence, as an SPDX identifier. */
  readonly license: string;
  /** Where it comes from. */
  readonly url: string;
}

/** A person or group credited with a line of detail (translators, acknowledgements). */
export interface AdwCreditedParty {
  readonly name: string;
  readonly detail: string;
}

/** What every app's about dialog says about Adwaita Clinical. */
export interface AdwLibraryCredits {
  readonly name: string;
  /** SPDX identifier of the library's licence. */
  readonly license: string;
  readonly copyright: string;
  /** The works NOTICE lists, with their licences (the about dialog's Legal page). */
  readonly works: readonly AdwCreditedWork[];
  /** Translators of the library's own strings (decision 0050). */
  readonly translators: readonly AdwCreditedParty[];
  /** Projects the library is built with (the Acknowledgements page). */
  readonly acknowledgements: readonly AdwCreditedParty[];
}

/**
 * The library's credits and licences, from `NOTICE`, so every app's about
 * dialog shows the same ones without copying NOTICE. `adw-about-dialog` shows
 * them by default (`libraryCredits`).
 */
export const ADW_LIBRARY_CREDITS: AdwLibraryCredits = {
  name: 'Adwaita Clinical',
  license: 'LGPL-3.0-or-later',
  copyright: '© 2026 The Adwaita Clinical contributors',
  works: [
    { name: 'libadwaita', license: 'LGPL-2.1-or-later', url: 'https://gitlab.gnome.org/GNOME/libadwaita' },
    { name: 'GTK', license: 'LGPL-2.1-or-later', url: 'https://gitlab.gnome.org/GNOME/gtk' },
    {
      name: 'Adwaita Clinical icon set',
      license: 'CC-BY-SA-3.0',
      url: 'https://gitlab.gnome.org/Teams/Design/icon-development-kit',
    },
    { name: 'Adwaita Sans and Adwaita Mono', license: 'OFL-1.1', url: 'https://gitlab.gnome.org/GNOME/adwaita-fonts' },
    { name: 'OpenDyslexic', license: 'OFL-1.1', url: 'https://opendyslexic.org' },
    { name: 'Terra', license: 'Apache-2.0', url: 'https://github.com/cerner/terra-core' },
  ],
  translators: [
    {
      name: $localize`:@@adw.about-dialog.library.gnome-translators:GNOME translation teams`,
      detail: 'ar, de, es, fi, fr, nl, pt, sv',
    },
  ],
  acknowledgements: [
    {
      name: $localize`:@@adw.about-dialog.library.gnome:The GNOME Project`,
      detail: $localize`:@@adw.about-dialog.library.gnome-detail:libadwaita, GTK, the Adwaita fonts and icons`,
    },
    {
      name: 'Cerner Innovation, Inc.',
      detail: $localize`:@@adw.about-dialog.library.terra-detail:Terra, the design source of the clinical components and icons`,
    },
    { name: 'Abbie Gonzalez', detail: 'OpenDyslexic' },
    {
      name: 'Angular',
      detail: $localize`:@@adw.about-dialog.library.angular-detail:Angular and the Angular CDK`,
    },
  ],
};
