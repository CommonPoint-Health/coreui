// SPDX-License-Identifier: LGPL-3.0-or-later
// Behaviour modelled on libadwaita src/adw-shortcuts-dialog.c, adw-shortcuts-section.c and
// adw-shortcuts-item.c (LGPL-2.1-or-later), used under LGPL-3.0-or-later.
import {
  ChangeDetectionStrategy,
  Component,
  Injectable,
  Injector,
  ViewEncapsulation,
  computed,
  inject,
  signal,
} from '@angular/core';
import { AdwToggleButton } from 'adwaita-clinical/button';
import { ADW_DIALOG_DATA, AdwDialogRef, AdwDialogService } from 'adwaita-clinical/dialog';
import { AdwEntry, AdwSearchEntry } from 'adwaita-clinical/entry';
import { AdwHeaderBar, AdwHeaderBarTitle } from 'adwaita-clinical/header-bar';
import { AdwClamp } from 'adwaita-clinical/layout';
import { AdwActionRow, AdwBoxedList, AdwRowSuffix } from 'adwaita-clinical/list';
import { AdwPreferencesGroup } from 'adwaita-clinical/preferences';
import { AdwStatusPage } from 'adwaita-clinical/status-page';
import { AdwToolbarView, AdwTopBar } from 'adwaita-clinical/toolbar-view';
import { AdwShortcutLabel } from './shortcut-label';

/** A shortcut (AdwShortcutsItem). */
export interface ShortcutsItem {
  title: string;
  /** GTK accelerator format, e.g. `<Primary>n` (see AdwShortcutLabel). */
  accelerator: string;
  subtitle?: string;
}

/** A group of shortcuts (AdwShortcutsSection); sections without a title continue the previous one. */
export interface ShortcutsSection {
  title?: string;
  items: ShortcutsItem[];
}

/**
 * The app's shortcuts, shown by the shortcuts dialog. Register sections where
 * the shortcuts are defined; unregister them when they go away.
 *
 * ```ts
 * const off = inject(AdwShortcutRegistry).register({ title: 'Orders', items: [{ title: 'New order', accelerator: '<Primary>n' }] });
 * ```
 */
@Injectable({ providedIn: 'root' })
export class AdwShortcutRegistry {
  private readonly list = signal<ShortcutsSection[]>([]);
  readonly sections = this.list.asReadonly();

  /** Adds a section; returns a function that removes it. */
  register(section: ShortcutsSection): () => void {
    this.list.update((l) => [...l, section]);
    return () => this.list.update((l) => l.filter((s) => s !== section));
  }
}

const TITLE = $localize`:@@adw.shortcuts-dialog.title:Keyboard Shortcuts`;
const SEARCH = $localize`:@@adw.shortcuts-dialog.search:Search shortcuts`;
const EMPTY_TITLE = $localize`:@@adw.shortcuts-dialog.empty-title:No Results Found`;
const EMPTY_DESCRIPTION = $localize`:@@adw.shortcuts-dialog.empty-description:Try a different search`;

/** The shortcuts dialog's contents (AdwShortcutsDialog). Internal. */
@Component({
  selector: 'adw-shortcuts-dialog',
  imports: [
    AdwToggleButton,
    AdwSearchEntry,
    AdwEntry,
    AdwPreferencesGroup,
    AdwBoxedList,
    AdwActionRow,
    AdwRowSuffix,
    AdwStatusPage,
    AdwShortcutLabel,
    AdwToolbarView,
    AdwTopBar,
    AdwHeaderBar,
    AdwHeaderBarTitle,
    AdwClamp,
  ],
  styleUrl: './shortcuts.scss',
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'adw-shortcuts-dialog' },
  template: `
    <!-- adw-shortcuts-dialog.ui: a toolbar view; the header bar's title widget is the search entry in a
         400px clamp, next to the dialog's close button. The dialog's title names it. -->
    <adw-toolbar-view>
      <adw-header-bar adwTopBar>
        <adw-clamp adwHeaderBarTitle class="search" [maximumSize]="400">
          <adw-search-entry (searchChanged)="search.set($event)">
            <input adw-entry type="search" [attr.aria-label]="searchLabel" [placeholder]="searchLabel" />
          </adw-search-entry>
        </adw-clamp>
      </adw-header-bar>
      <adw-clamp class="page">
        @if (!searching()) {
          @if (titled().length > 1) {
            <div class="navigation-box" role="group" [attr.aria-label]="title">
              @for (s of titled(); track s) {
                <button adw-toggle-button [active]="selected() === s" (click)="toggle(s)">{{ s.title }}</button>
              }
            </div>
          }
          @for (group of shownGroups(); track group) {
            <adw-preferences-group [title]="group.title ?? ''">
              @for (item of group.items; track item) {
                <adw-action-row class="shortcut-row" [title]="item.title" [subtitle]="item.subtitle ?? ''">
                  <adw-shortcut-label adwRowSuffix [accelerator]="item.accelerator" />
                </adw-action-row>
              }
            </adw-preferences-group>
          }
        } @else if (results().length) {
          <adw-boxed-list>
            @for (item of results(); track item) {
              <adw-action-row class="shortcut-row" [title]="item.title" [subtitle]="item.subtitle ?? ''">
                <adw-shortcut-label adwRowSuffix [accelerator]="item.accelerator" />
              </adw-action-row>
            }
          </adw-boxed-list>
        } @else {
          <adw-status-page iconName="edit-find-symbolic" [title]="emptyTitle" [description]="emptyDescription" compact />
        }
      </adw-clamp>
    </adw-toolbar-view>
  `,
})
export class AdwShortcutsDialogContent {
  private readonly data = inject(ADW_DIALOG_DATA) as { sections: () => readonly ShortcutsSection[] };
  protected readonly ref = inject(AdwDialogRef);
  protected readonly title = TITLE;
  protected readonly searchLabel = SEARCH;
  protected readonly emptyTitle = EMPTY_TITLE;
  protected readonly emptyDescription = EMPTY_DESCRIPTION;

  protected readonly search = signal('');
  protected readonly searching = computed(() => this.search().trim().length > 0);
  protected readonly selected = signal<ShortcutsSection | null>(null);
  protected readonly titled = computed(() => this.data.sections().filter((s) => !!s.title));

  /** select_section: a selected section shows with the untitled sections that follow it. */
  protected readonly shownGroups = computed(() => {
    const all = this.data.sections();
    const selected = this.selected();
    if (!selected) return all;
    const start = all.indexOf(selected);
    let end = start + 1;
    while (end < all.length && !all[end]!.title) end++;
    return all.slice(start, end);
  });

  /** Search matches titles and subtitles (case-insensitive). */
  protected readonly results = computed(() => {
    const q = this.search().trim().toLocaleLowerCase();
    return this.data
      .sections()
      .flatMap((s) => s.items)
      .filter((i) => i.title.toLocaleLowerCase().includes(q) || (i.subtitle ?? '').toLocaleLowerCase().includes(q));
  });

  protected toggle(section: ShortcutsSection): void {
    this.selected.set(this.selected() === section ? null : section);
  }
}


/**
 * Opens the shortcuts dialog (AdwShortcutsDialog) with the registry's
 * sections, or the ones given.
 *
 * ```ts
 * inject(AdwShortcutsDialogService).open();
 * ```
 *
 * GTK apps open it with Ctrl+? (`<Primary>question`); bind that in the app.
 */
@Injectable({ providedIn: 'root' })
export class AdwShortcutsDialogService {
  private readonly dialogs = inject(AdwDialogService);
  private readonly registry = inject(AdwShortcutRegistry);

  open(sections?: ShortcutsSection[], injector?: Injector): AdwDialogRef<void> {
    return this.dialogs.open<void>(AdwShortcutsDialogContent, {
      title: TITLE,
      contentWidth: 600,
      contentHeight: 640,
      data: { sections: sections ? () => sections : this.registry.sections },
      sheetClass: 'shortcuts',
      focus: 'input[type=search]',
      injector,
    });
  }
}
