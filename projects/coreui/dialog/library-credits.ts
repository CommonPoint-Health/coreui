// SPDX-License-Identifier: LGPL-3.0-or-later
// The library's own credits for the about dialog (decision 0067). Kept in step with NOTICE by
// tools/notice.test.mjs: every NOTICE section is a `works` entry with the same name and licence.

/** A third-party work the library includes or derives from (a NOTICE section). */
export interface CpuiCreditedWork {
  /** Its name, as NOTICE heads its section. */
  readonly name: string;
  /** Its licence, as an SPDX identifier. */
  readonly license: string;
  /** Where it comes from. */
  readonly url: string;
}

/** A person or group credited with a line of detail (translators, acknowledgements). */
export interface CpuiCreditedParty {
  readonly name: string;
  readonly detail: string;
}

/** What every app's about dialog says about CommonPoint Health CoreUI. */
export interface CpuiLibraryCredits {
  readonly name: string;
  /** SPDX identifier of the library's licence. */
  readonly license: string;
  readonly copyright: string;
  /** The works NOTICE lists, with their licences (the about dialog's Legal page). */
  readonly works: readonly CpuiCreditedWork[];
  /** Translators of the library's own strings (decision 0050). */
  readonly translators: readonly CpuiCreditedParty[];
  /** Projects the library is built with (the Acknowledgements page). */
  readonly acknowledgements: readonly CpuiCreditedParty[];
}

/**
 * The library's credits and licences, from `NOTICE`, so every app's about
 * dialog shows the same ones without copying NOTICE. `cpui-about-dialog` shows
 * them by default (`libraryCredits`).
 */
export const CPUI_LIBRARY_CREDITS: CpuiLibraryCredits = {
  name: 'CommonPoint Health CoreUI',
  license: 'LGPL-3.0-or-later',
  copyright: '© 2026 The CommonPoint Health CoreUI contributors',
  works: [
    { name: 'libadwaita', license: 'LGPL-2.1-or-later', url: 'https://gitlab.gnome.org/GNOME/libadwaita' },
    { name: 'GTK', license: 'LGPL-2.1-or-later', url: 'https://gitlab.gnome.org/GNOME/gtk' },
    {
      name: 'CommonPoint Health CoreUI icon set',
      license: 'CC-BY-SA-3.0',
      url: 'https://gitlab.gnome.org/Teams/Design/icon-development-kit',
    },
    { name: 'Adwaita Sans and Adwaita Mono', license: 'OFL-1.1', url: 'https://gitlab.gnome.org/GNOME/adwaita-fonts' },
    { name: 'OpenDyslexic', license: 'OFL-1.1', url: 'https://opendyslexic.org' },
    { name: 'Terra', license: 'Apache-2.0', url: 'https://github.com/cerner/terra-core' },
  ],
  translators: [
    {
      name: $localize`:@@cpui.about-dialog.library.gnome-translators:GNOME translation teams`,
      detail: 'ar, de, es, fi, fr, nl, pt, sv',
    },
  ],
  acknowledgements: [
    {
      name: $localize`:@@cpui.about-dialog.library.gnome:The GNOME Project`,
      detail: $localize`:@@cpui.about-dialog.library.gnome-detail:libadwaita, GTK, the Adwaita fonts and icons`,
    },
    {
      name: 'Cerner Innovation, Inc.',
      detail: $localize`:@@cpui.about-dialog.library.terra-detail:Terra, the design source of the clinical components and icons`,
    },
    { name: 'Abbie Gonzalez', detail: 'OpenDyslexic' },
    {
      name: 'Angular',
      detail: $localize`:@@cpui.about-dialog.library.angular-detail:Angular and the Angular CDK`,
    },
  ],
};
