// SPDX-License-Identifier: LGPL-3.0-or-later
// Behaviour modelled on libadwaita src/adw-about-dialog.c and adw-about-dialog.ui
// (LGPL-2.1-or-later), used under LGPL-3.0-or-later.
import {
  ChangeDetectionStrategy,
  Component,
  ViewEncapsulation,
  booleanAttribute,
  computed,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { __twoWay } from 'adwaita-clinical';
import { Clipboard } from '@angular/cdk/clipboard';
import { AdwButton } from 'adwaita-clinical/button';
import { AdwHeaderBar } from 'adwaita-clinical/header-bar';
import { AdwIcon, type IconName } from 'adwaita-clinical/icon';
import { AdwLink } from 'adwaita-clinical/link';
import { AdwActionRow, AdwLinkRow, AdwRowSuffix } from 'adwaita-clinical/list';
import { AdwNavigationPage, AdwNavigationPageContent, AdwNavigationView } from 'adwaita-clinical/navigation';
import { AdwPreferencesGroup, AdwPreferencesPage } from 'adwaita-clinical/preferences';
import { AdwToast, AdwToastOverlay } from 'adwaita-clinical/toast';
import { AdwToolbarView, AdwTopBar } from 'adwaita-clinical/toolbar-view';
import { AdwDialog, AdwDialogContent } from './dialog';
import type { DialogPresentation } from './dialog-container';
import { ADW_LIBRARY_CREDITS, type AdwLibraryCredits } from './library-credits';

const ABOUT = $localize`:@@adw.about-dialog.title:About`;
const WEBSITE = $localize`:@@adw.about-dialog.website:Website`;
const SUPPORT = $localize`:@@adw.about-dialog.support:Support Questions`;
const ISSUE = $localize`:@@adw.about-dialog.issue:Report an Issue`;
const CREDITS = $localize`:@@adw.about-dialog.credits:Credits`;
const LEGAL = $localize`:@@adw.about-dialog.legal:Legal`;
const ACKNOWLEDGEMENTS = $localize`:@@adw.about-dialog.acknowledgements:Acknowledgements`;
const DEVELOPERS = $localize`:@@adw.about-dialog.developers:Developers`;
const DESIGNERS = $localize`:@@adw.about-dialog.designers:Designers`;
const ARTISTS = $localize`:@@adw.about-dialog.artists:Artists`;
const DOCUMENTERS = $localize`:@@adw.about-dialog.documenters:Documenters`;
const TRANSLATORS = $localize`:@@adw.about-dialog.translators:Translators`;
const BUILT_WITH = $localize`:@@adw.about-dialog.built-with:Built with`;
const THIS_APPLICATION = $localize`:@@adw.about-dialog.this-application:This Application`;
const COPIED = $localize`:@@adw.about-dialog.copied:Copied to clipboard`;

function copyVersionLabel(version: string): string {
  return $localize`:@@adw.about-dialog.copy-version:Copy version ${version}:VERSION:`;
}

/** Marks where the licence link goes in the warranty sentence. */
const LINK = '\u{E000}';
/** gtk_about_dialog / adw-about-dialog.c get_license_text: the warranty notice around the licence's link. */
const WARRANTY = $localize`:@@adw.about-dialog.warranty:This application comes with absolutely no warranty. See the ${LINK}:LICENSE: for details.`;

/** The licences libadwaita names (adw-about-dialog.c gtk_license_info), by SPDX identifier. */
export type AdwLicenseType =
  | 'GPL-2.0-or-later'
  | 'GPL-3.0-or-later'
  | 'LGPL-2.1-or-later'
  | 'LGPL-3.0-or-later'
  | 'BSD-2-Clause'
  | 'MIT'
  | 'Artistic-2.0'
  | 'GPL-2.0-only'
  | 'GPL-3.0-only'
  | 'LGPL-2.1-only'
  | 'LGPL-3.0-only'
  | 'AGPL-3.0-or-later'
  | 'AGPL-3.0-only'
  | 'BSD-3-Clause'
  | 'Apache-2.0'
  | 'MPL-2.0'
  | '0BSD';

/** adw-about-dialog.c gtk_license_info: each licence's name and URL. */
const LICENSES: Record<AdwLicenseType, { name: string; url: string }> = {
  'GPL-2.0-or-later': {
    name: $localize`:@@adw.about-dialog.license.gpl-2.0-or-later:GNU General Public License, version 2 or later`,
    url: 'https://www.gnu.org/licenses/old-licenses/gpl-2.0.html',
  },
  'GPL-3.0-or-later': {
    name: $localize`:@@adw.about-dialog.license.gpl-3.0-or-later:GNU General Public License, version 3 or later`,
    url: 'https://www.gnu.org/licenses/gpl-3.0.html',
  },
  'LGPL-2.1-or-later': {
    name: $localize`:@@adw.about-dialog.license.lgpl-2.1-or-later:GNU Lesser General Public License, version 2.1 or later`,
    url: 'https://www.gnu.org/licenses/old-licenses/lgpl-2.1.html',
  },
  'LGPL-3.0-or-later': {
    name: $localize`:@@adw.about-dialog.license.lgpl-3.0-or-later:GNU Lesser General Public License, version 3 or later`,
    url: 'https://www.gnu.org/licenses/lgpl-3.0.html',
  },
  'BSD-2-Clause': {
    name: $localize`:@@adw.about-dialog.license.bsd-2-clause:BSD 2-Clause License`,
    url: 'https://opensource.org/licenses/bsd-license.php',
  },
  MIT: {
    name: $localize`:@@adw.about-dialog.license.mit:The MIT License (MIT)`,
    url: 'https://opensource.org/licenses/mit-license.php',
  },
  'Artistic-2.0': {
    name: $localize`:@@adw.about-dialog.license.artistic-2.0:Artistic License 2.0`,
    url: 'https://opensource.org/licenses/artistic-license-2.0.php',
  },
  'GPL-2.0-only': {
    name: $localize`:@@adw.about-dialog.license.gpl-2.0-only:GNU General Public License, version 2 only`,
    url: 'https://www.gnu.org/licenses/old-licenses/gpl-2.0.html',
  },
  'GPL-3.0-only': {
    name: $localize`:@@adw.about-dialog.license.gpl-3.0-only:GNU General Public License, version 3 only`,
    url: 'https://www.gnu.org/licenses/gpl-3.0.html',
  },
  'LGPL-2.1-only': {
    name: $localize`:@@adw.about-dialog.license.lgpl-2.1-only:GNU Lesser General Public License, version 2.1 only`,
    url: 'https://www.gnu.org/licenses/old-licenses/lgpl-2.1.html',
  },
  'LGPL-3.0-only': {
    name: $localize`:@@adw.about-dialog.license.lgpl-3.0-only:GNU Lesser General Public License, version 3 only`,
    url: 'https://www.gnu.org/licenses/lgpl-3.0.html',
  },
  'AGPL-3.0-or-later': {
    name: $localize`:@@adw.about-dialog.license.agpl-3.0-or-later:GNU Affero General Public License, version 3 or later`,
    url: 'https://www.gnu.org/licenses/agpl-3.0.html',
  },
  'AGPL-3.0-only': {
    name: $localize`:@@adw.about-dialog.license.agpl-3.0-only:GNU Affero General Public License, version 3 only`,
    url: 'https://www.gnu.org/licenses/agpl-3.0.html',
  },
  'BSD-3-Clause': {
    name: $localize`:@@adw.about-dialog.license.bsd-3-clause:BSD 3-Clause License`,
    url: 'https://opensource.org/licenses/BSD-3-Clause',
  },
  'Apache-2.0': {
    name: $localize`:@@adw.about-dialog.license.apache-2.0:Apache License, Version 2.0`,
    url: 'https://opensource.org/licenses/Apache-2.0',
  },
  'MPL-2.0': {
    name: $localize`:@@adw.about-dialog.license.mpl-2.0:Mozilla Public License 2.0`,
    url: 'https://opensource.org/licenses/MPL-2.0',
  },
  '0BSD': {
    name: $localize`:@@adw.about-dialog.license.0bsd:BSD Zero-Clause License`,
    url: 'https://opensource.org/license/0bsd',
  },
};

/** A titled list of people (adw_about_dialog_add_credit_section, add_acknowledgement_section). */
export interface AboutCreditSection {
  readonly title: string;
  /** "Name", "Name <email@example.org>" or "Name https://example.org" (a link row). */
  readonly people: readonly string[];
}

/** A component the app credits on the Legal page (adw_about_dialog_add_legal_section). */
export interface AboutLegalSection {
  readonly title: string;
  readonly copyright?: string;
  /** A known licence, shown as the warranty notice with a link; or give `license`. */
  readonly licenseType?: AdwLicenseType;
  /** The licence text, when it is not a known type. */
  readonly license?: string;
}

/** A link on the main page (adw_about_dialog_add_link). */
export interface AboutLink {
  readonly title: string;
  readonly url: string;
}

/** A person row: a name, and a link from "<email>" or a trailing URL (adw-about-dialog.c add_credits_section). */
interface PersonRow {
  readonly name: string;
  readonly uri: string | null;
  readonly detail: string;
}

/** A licence notice on the Legal page. */
interface LegalBlock {
  readonly title: string;
  readonly copyright: string;
  readonly text: string;
  /** The warranty sentence split around the licence link, or null. */
  readonly link: { readonly before: string; readonly name: string; readonly url: string; readonly after: string } | null;
}

/** "Name <email>" → mailto link; "Name https://…" → link; else the name (add_credits_section). */
function parsePerson(entry: string): PersonRow {
  const email = /^(.*?)\s*<([^<>\s]+@[^<>\s]+)>\s*$/.exec(entry);
  if (email) return { name: email[1]!.trim() || email[2]!, uri: `mailto:${email[2]}`, detail: '' };
  const url = /^(.*?)\s+((?:https?|ftp):\/\/\S+)\s*$/.exec(entry);
  if (url) return { name: url[1]!.trim(), uri: url[2]!, detail: '' };
  return { name: entry.trim(), uri: null, detail: '' };
}

function legalBlock(title: string, copyright: string | undefined, type: AdwLicenseType | undefined, text: string | undefined): LegalBlock {
  const known = type ? LICENSES[type] : undefined;
  if (!known) return { title, copyright: copyright ?? '', text: text ?? '', link: null };
  const [before = '', after = ''] = WARRANTY.split(LINK);
  return { title, copyright: copyright ?? '', text: '', link: { before, name: known.name, url: known.url, after } };
}

/**
 * The application's about dialog (AdwAboutDialog): its icon, name, developer
 * and version, links to its website and issue tracker, and pages for
 * Credits, Legal and Acknowledgements that slide in over the main page.
 *
 * ```html
 * <adw-about-dialog [(open)]="aboutOpen" applicationName="CommonPoint" applicationIcon="hospital-symbolic"
 *                   developerName="CommonPoint contributors" version="2.4.0" website="https://example.org"
 *                   issueUrl="https://example.org/issues" [developers]="['CommonPoint maintainers']"
 *                   copyright="© 2026 CommonPoint contributors" licenseType="AGPL-3.0-or-later" />
 * ```
 *
 * The library's own credits (`ADW_LIBRARY_CREDITS`: its licence, the works
 * NOTICE lists, the GNOME translators and acknowledgements) are added to the
 * Credits, Legal and Acknowledgements pages, so every app shows the same ones.
 * The version button copies the version and says so in a toast. Escape or
 * Back on a page goes back to the main page, focus returning to the row that
 * opened it; Escape on the main page closes the dialog. Not ported (decision
 * 0067): release notes, details / comments, troubleshooting and debug info,
 * other apps.
 */
@Component({
  selector: 'adw-about-dialog',
  exportAs: 'adwAboutDialog',
  imports: [
    AdwDialog,
    AdwDialogContent,
    AdwToastOverlay,
    AdwNavigationView,
    AdwNavigationPage,
    AdwNavigationPageContent,
    AdwToolbarView,
    AdwTopBar,
    AdwHeaderBar,
    AdwPreferencesPage,
    AdwPreferencesGroup,
    AdwActionRow,
    AdwLinkRow,
    AdwRowSuffix,
    AdwButton,
    AdwIcon,
    AdwLink,
  ],
  styleUrl: './about-dialog.scss',
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'adw-about-dialog-declaration', style: 'display: none' },
  template: `
    <adw-dialog [(open)]="openState" [title]="title()" [contentWidth]="360" [presentation]="presentation()"
                [canClose]="canClose()"
                sheetClass="about" (closed)="onClosed()">
      <ng-template adwDialogContent>
        <adw-toast-overlay class="adw-about-dialog">
          <adw-navigation-view [(navigationStack)]="navigationStack">
            <adw-navigation-page tag="main" [title]="title()">
              <adw-toolbar-view class="main">
                <adw-header-bar adwTopBar [showTitle]="false" />
                <adw-preferences-page class="main-page">
                  <div class="app-details">
                    @if (applicationIconSrc(); as src) {
                      <img class="app-icon" [src]="src" alt="" />
                    } @else if (applicationIcon(); as icon) {
                      <div class="app-icon symbolic" aria-hidden="true"><adw-icon [name]="icon" /></div>
                    }
                    @if (applicationName()) {
                      <h2 class="title-1 app-name">{{ applicationName() }}</h2>
                    }
                    @if (developerName()) {
                      <p class="developer-name">{{ developerName() }}</p>
                    }
                    @if (version()) {
                      <button adw-button class="app-version" [attr.aria-label]="copyVersionLabel()"
                              (click)="copyVersion()">{{ version() }}</button>
                    }
                  </div>
                  @if (website() || links().length || supportUrl() || issueUrl()) {
                    <adw-preferences-group class="links">
                      @if (website()) {
                        <adw-link-row [title]="websiteLabel" [uri]="website()" />
                      }
                      @for (link of links(); track $index) {
                        <adw-link-row [title]="link.title" [uri]="link.url" />
                      }
                      @if (supportUrl()) {
                        <adw-link-row [title]="supportLabel" [uri]="supportUrl()" />
                      }
                      @if (issueUrl()) {
                        <adw-link-row [title]="issueLabel" [uri]="issueUrl()" />
                      }
                    </adw-preferences-group>
                  }
                  <adw-preferences-group class="pages">
                    <adw-action-row class="credits-row" activatable [title]="creditsLabel" (activated)="show('credits')">
                      <adw-icon adwRowSuffix name="go-next-symbolic" />
                    </adw-action-row>
                    <adw-action-row class="legal-row" activatable [title]="legalLabel" (activated)="show('legal')">
                      <adw-icon adwRowSuffix name="go-next-symbolic" />
                    </adw-action-row>
                    <adw-action-row class="acknowledgements-row" activatable [title]="acknowledgementsLabel"
                                    (activated)="show('acknowledgements')">
                      <adw-icon adwRowSuffix name="go-next-symbolic" />
                    </adw-action-row>
                  </adw-preferences-group>
                </adw-preferences-page>
              </adw-toolbar-view>
            </adw-navigation-page>

            <adw-navigation-page tag="credits" [title]="creditsLabel">
              <ng-template adwNavigationPageContent>
                <adw-toolbar-view>
                  <adw-header-bar adwTopBar />
                  <adw-preferences-page class="subpage credits">
                    @for (section of creditSections_(); track $index) {
                      <adw-preferences-group [title]="section.title">
                        @for (person of section.people; track $index) {
                          @if (person.uri) {
                            <adw-link-row [title]="person.name" [subtitle]="person.detail" [uri]="person.uri" />
                          } @else {
                            <adw-action-row [title]="person.name" [subtitle]="person.detail" />
                          }
                        }
                      </adw-preferences-group>
                    }
                  </adw-preferences-page>
                </adw-toolbar-view>
              </ng-template>
            </adw-navigation-page>

            <adw-navigation-page tag="legal" [title]="legalLabel">
              <ng-template adwNavigationPageContent>
                <adw-toolbar-view>
                  <adw-header-bar adwTopBar />
                  <adw-preferences-page class="subpage legal">
                    @for (block of legalBlocks(); track $index) {
                      <section class="legal-section">
                        <h3 class="heading">{{ block.title }}</h3>
                        @if (block.copyright) {
                          <p class="dimmed">{{ block.copyright }}</p>
                        }
                        @if (block.link; as link) {
                          <p>{{ link.before }}<a adw-link [href]="link.url" target="_blank" rel="noopener noreferrer">{{ link.name }}</a>{{ link.after }}</p>
                        } @else if (block.text) {
                          <p class="license-text">{{ block.text }}</p>
                        }
                      </section>
                    }
                    <adw-preferences-group class="library-works">
                      @for (work of libraryCredits().works; track work.name) {
                        <adw-action-row [title]="work.name">
                          <span adwRowSuffix class="caption dimmed">{{ work.license }}</span>
                        </adw-action-row>
                      }
                    </adw-preferences-group>
                  </adw-preferences-page>
                </adw-toolbar-view>
              </ng-template>
            </adw-navigation-page>

            <adw-navigation-page tag="acknowledgements" [title]="acknowledgementsLabel">
              <ng-template adwNavigationPageContent>
                <adw-toolbar-view>
                  <adw-header-bar adwTopBar />
                  <adw-preferences-page class="subpage acknowledgements">
                    @for (section of acknowledgementSections_(); track $index) {
                      <adw-preferences-group [title]="section.title">
                        @for (person of section.people; track $index) {
                          @if (person.uri) {
                            <adw-link-row [title]="person.name" [subtitle]="person.detail" [uri]="person.uri" />
                          } @else {
                            <adw-action-row [title]="person.name" [subtitle]="person.detail" />
                          }
                        }
                      </adw-preferences-group>
                    }
                  </adw-preferences-page>
                </adw-toolbar-view>
              </ng-template>
            </adw-navigation-page>
          </adw-navigation-view>
        </adw-toast-overlay>
      </ng-template>
    </adw-dialog>
  `,
})
export class AdwAboutDialog {
  private readonly clipboard = inject(Clipboard);

  protected readonly websiteLabel = WEBSITE;
  protected readonly supportLabel = SUPPORT;
  protected readonly issueLabel = ISSUE;
  protected readonly creditsLabel = CREDITS;
  protected readonly legalLabel = LEGAL;
  protected readonly acknowledgementsLabel = ACKNOWLEDGEMENTS;

  /** Whether the dialog is shown. */
  readonly open = input(false, { transform: booleanAttribute });
  readonly openChange = output<boolean>();
  /** Current `open`: follows the input; `set()` changes it from code and emits `openChange`. */
  readonly openState = __twoWay(this.open, this.openChange);
  /** The dialog's name (AdwDialog:title). Default "About". */
  readonly title = input<string>(ABOUT);
  /** `auto` (a bottom sheet when the window is narrow), `floating` or `bottom-sheet`. */
  readonly presentation = input<DialogPresentation>('auto');

  /** The application's icon, an icon name (AdwAboutDialog:application-icon). */
  readonly applicationIcon = input<IconName | null>(null);
  /** An image for the application's icon instead of an icon name. Decorative: the name follows it. */
  readonly applicationIconSrc = input<string | null>(null);
  /** AdwAboutDialog:application-name. */
  readonly applicationName = input<string>('');
  /** The person or organisation that made the application (AdwAboutDialog:developer-name). */
  readonly developerName = input<string>('');
  /** AdwAboutDialog:version. The version button copies it. */
  readonly version = input<string>('');
  /** AdwAboutDialog:website. */
  readonly website = input<string>('');
  /** AdwAboutDialog:support-url. */
  readonly supportUrl = input<string>('');
  /** AdwAboutDialog:issue-url. */
  readonly issueUrl = input<string>('');
  /** More links after the website (adw_about_dialog_add_link). */
  readonly links = input<readonly AboutLink[]>([]);

  /** AdwAboutDialog:developers ("Name", "Name <email>", "Name https://…"). */
  readonly developers = input<readonly string[]>([]);
  /** AdwAboutDialog:designers. */
  readonly designers = input<readonly string[]>([]);
  /** AdwAboutDialog:artists. */
  readonly artists = input<readonly string[]>([]);
  /** AdwAboutDialog:documenters. */
  readonly documenters = input<readonly string[]>([]);
  /** The app's translators, one per line (AdwAboutDialog:translator-credits). */
  readonly translatorCredits = input<string>('');
  /** More credit sections, after the documenters (adw_about_dialog_add_credit_section). */
  readonly creditSections = input<readonly AboutCreditSection[]>([]);

  /** The application's copyright line (AdwAboutDialog:copyright). */
  readonly copyright = input<string>('');
  /** The application's licence, by SPDX identifier (AdwAboutDialog:license-type). */
  readonly licenseType = input<AdwLicenseType | null>(null);
  /** The licence text, when it is not a known type (AdwAboutDialog:license). */
  readonly license = input<string>('');
  /** More components the app credits (adw_about_dialog_add_legal_section). */
  readonly legalSections = input<readonly AboutLegalSection[]>([]);
  /** Acknowledgement sections (adw_about_dialog_add_acknowledgement_section). */
  readonly acknowledgementSections = input<readonly AboutCreditSection[]>([]);

  /** The library's credits, added to every page. Default `ADW_LIBRARY_CREDITS`. */
  readonly libraryCredits = input<AdwLibraryCredits>(ADW_LIBRARY_CREDITS);
  /** Escape, the dimming and the close button close it (AdwDialog:can-close). */
  readonly canClose = input(true, { transform: booleanAttribute });

  /** The dialog closed. */
  readonly closed = output<void>();

  /** Page tags, main first; empty: the main page. */
  protected readonly navigationStack = signal<readonly string[]>([]);
  private readonly overlay = viewChild(AdwToastOverlay);

  protected readonly copyVersionLabel = computed(() => copyVersionLabel(this.version()));

  /** Credits: developers, designers, artists, documenters, the app's sections, then translators (decision 0067). */
  protected readonly creditSections_ = computed(() => {
    const sections: { title: string; people: PersonRow[] }[] = [];
    const add = (title: string, people: readonly string[]) => {
      const rows = people.filter((p) => p.trim()).map(parsePerson);
      if (rows.length) sections.push({ title, people: rows });
    };
    add(DEVELOPERS, this.developers());
    add(DESIGNERS, this.designers());
    add(ARTISTS, this.artists());
    add(DOCUMENTERS, this.documenters());
    for (const section of this.creditSections()) add(section.title, section.people);
    const translators = this.translatorCredits().split('\n').filter((p) => p.trim()).map(parsePerson);
    const library = this.libraryCredits().translators.map((t) => ({ name: t.name, uri: null, detail: t.detail }));
    if (translators.length || library.length) sections.push({ title: TRANSLATORS, people: [...translators, ...library] });
    return sections;
  });

  /** Legal: the application, its extra sections, then the library and the works it includes. */
  protected readonly legalBlocks = computed(() => {
    const blocks: LegalBlock[] = [];
    if (this.copyright() || this.licenseType() || this.license()) {
      blocks.push(
        legalBlock(this.applicationName() || THIS_APPLICATION, this.copyright(), this.licenseType() ?? undefined, this.license()),
      );
    }
    for (const section of this.legalSections()) {
      blocks.push(legalBlock(section.title, section.copyright, section.licenseType, section.license));
    }
    const library = this.libraryCredits();
    const type = library.license in LICENSES ? (library.license as AdwLicenseType) : undefined;
    blocks.push(legalBlock(library.name, library.copyright, type, type ? undefined : library.license));
    return blocks;
  });

  /** Acknowledgements: the app's sections, then what the library is built with. */
  protected readonly acknowledgementSections_ = computed(() => {
    const sections = this.acknowledgementSections()
      .map((s) => ({ title: s.title, people: s.people.filter((p) => p.trim()).map(parsePerson) }))
      .filter((s) => s.people.length);
    const library = this.libraryCredits().acknowledgements.map((a) => ({ name: a.name, uri: null, detail: a.detail }));
    if (library.length) sections.push({ title: BUILT_WITH, people: library });
    return sections;
  });

  /** Slides in the Credits, Legal or Acknowledgements page. */
  show(page: 'credits' | 'legal' | 'acknowledgements'): void {
    this.navigationStack.set(['main', page]);
  }

  /** copy_property_cb: the version to the clipboard, and a toast. */
  protected copyVersion(): void {
    if (!this.version()) return;
    this.clipboard.copy(this.version());
    this.overlay()?.add(new AdwToast({ title: COPIED }));
  }

  protected onClosed(): void {
    this.navigationStack.set([]);
    this.closed.emit();
  }
}
