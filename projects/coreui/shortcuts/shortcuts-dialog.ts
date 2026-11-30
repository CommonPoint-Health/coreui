// SPDX-License-Identifier: LGPL-3.0-or-later
// Behaviour modelled on libadwaita src/adw-shortcuts-dialog.c, adw-shortcuts-section.c and
// adw-shortcuts-item.c (LGPL-2.1-or-later), used under LGPL-3.0-or-later.
import { DOCUMENT, isPlatformBrowser } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  Injectable,
  Injector,
  PLATFORM_ID,
  ViewEncapsulation,
  computed,
  inject,
  provideEnvironmentInitializer,
  signal,
  type EnvironmentProviders,
} from '@angular/core';
import { CpuiToggleButton } from 'commonpoint-health-coreui/button';
import { CPUI_DIALOG_DATA, CpuiDialogRef, CpuiDialogService } from 'commonpoint-health-coreui/dialog';
import { CpuiEntry, CpuiSearchEntry } from 'commonpoint-health-coreui/entry';
import { CpuiHeaderBar, CpuiHeaderBarTitle } from 'commonpoint-health-coreui/header-bar';
import { CpuiClamp } from 'commonpoint-health-coreui/layout';
import { CpuiActionRow, CpuiBoxedList, CpuiRowSuffix } from 'commonpoint-health-coreui/list';
import { CpuiPreferencesGroup } from 'commonpoint-health-coreui/preferences';
import { CpuiStatusPage } from 'commonpoint-health-coreui/status-page';
import { CpuiToolbarView, CpuiTopBar } from 'commonpoint-health-coreui/toolbar-view';
import { CpuiShortcutLabel } from './shortcut-label';
import { isBindableAccelerator, matchAccelerator } from './shortcut-match';
import { __CpuiShortcutsStyles } from './shortcuts-styles';
import { __loadStyles, __isApplePlatform } from 'commonpoint-health-coreui';

/** A shortcut (CpuiShortcutsItem). */
export interface ShortcutsItem {
  title: string;
  /** GTK accelerator format, e.g. `<Primary>n` (see CpuiShortcutLabel). */
  accelerator: string;
  subtitle?: string;
  /** Run when the shortcut is pressed; listing and binding the shortcut at once (see `CpuiShortcutRegistry.bind`). */
  action?: ShortcutHandler;
}

/** A group of shortcuts (CpuiShortcutsSection); sections without a title continue the previous one. */
export interface ShortcutsSection {
  title?: string;
  items: ShortcutsItem[];
}

/**
 * Handles a pressed shortcut. Return `false` to leave the key to the next
 * binding (and to the page); anything else marks it handled (`preventDefault`).
 */
export type ShortcutHandler = (event: KeyboardEvent) => boolean | void;

/** Where and when a binding applies. */
export interface ShortcutBindingOptions {
  /** Only while focus is inside this element. Bindings in an inner scope go first. */
  scope?: Element | ElementRef<Element>;
  /** Also while a text field has focus. Off by default, so typing is never taken over. */
  allowInEditable?: boolean;
}

interface Binding {
  readonly accelerator: string;
  readonly handler: ShortcutHandler;
  readonly scope: Element | null;
  readonly allowInEditable: boolean;
  readonly order: number;
}

// Input types that take typed text (anything else, e.g. a checkbox, does not).
const NOT_TEXT = new Set(['button', 'checkbox', 'color', 'file', 'hidden', 'image', 'radio', 'range', 'reset', 'submit']);

function isEditable(target: Element): boolean {
  if (target instanceof HTMLElement && target.isContentEditable) return true;
  if (target.closest('textarea, select, [contenteditable]:not([contenteditable="false"])')) return true;
  const input = target.closest('input');
  return !!input && !NOT_TEXT.has(input.type);
}

/**
 * The app's shortcuts: listed by the shortcuts dialog, and run when pressed.
 * Register sections where the shortcuts are defined; unregister them when they
 * go away. An item with an `action` is bound as well as listed.
 *
 * ```ts
 * const registry = inject(CpuiShortcutRegistry);
 * const off = registry.register({ title: 'Orders', items: [{ title: 'New order', accelerator: '<Primary>n', action: () => this.create() }] });
 * const unbind = registry.bind('<Primary>f', () => this.search.open(), { scope: this.el });
 * ```
 *
 * Accelerators use GTK's format (see CpuiShortcutLabel); `<Primary>` is ⌘ on
 * Apple systems and Ctrl elsewhere. Only single combinations are bound:
 * sequences, ranges and keys pressed together are listed but never run.
 * One keydown listener on the document dispatches every binding (in the browser
 * only); events another handler already handled are left alone.
 */
@Injectable({ providedIn: 'root' })
export class CpuiShortcutRegistry {
  private readonly doc = inject(DOCUMENT);
  private readonly browser = isPlatformBrowser(inject(PLATFORM_ID));
  private readonly apple = __isApplePlatform(this.doc.defaultView?.navigator);
  private readonly list = signal<ShortcutsSection[]>([]);
  private bindings: Binding[] = [];
  private count = 0;
  private listening = false;
  private readonly onKeydown = (event: Event) => this.dispatch(event as KeyboardEvent);

  /** The registered sections, in order. */
  readonly sections = this.list.asReadonly();

  constructor() {
    inject(DestroyRef).onDestroy(() => {
      if (this.listening) this.doc.removeEventListener('keydown', this.onKeydown);
    });
  }

  /** Adds a section, binding its items' actions; returns a function that removes it again. */
  register(section: ShortcutsSection): () => void {
    this.list.update((l) => [...l, section]);
    const unbind = section.items.flatMap((i) => (i.action ? [this.bind(i.accelerator, i.action)] : []));
    return () => {
      unbind.forEach((off) => off());
      this.list.update((l) => l.filter((s) => s !== section));
    };
  }

  /**
   * Runs `handler` when the shortcut is pressed; returns a function that unbinds it.
   * Among bindings that match, those scoped to the innermost element containing
   * focus go first, then the most recently bound.
   */
  bind(accelerator: string, handler: ShortcutHandler, options: ShortcutBindingOptions = {}): () => void {
    if (!isBindableAccelerator(accelerator)) {
      throw new Error(
        `CpuiShortcutRegistry: "${accelerator}" has no single key combination to bind. Bind one combination, ` +
          'or list the accelerator in a section item without an action.',
      );
    }
    const scope = options.scope instanceof ElementRef ? options.scope.nativeElement : (options.scope ?? null);
    const binding: Binding = {
      accelerator,
      handler,
      scope,
      allowInEditable: !!options.allowInEditable,
      order: this.count++,
    };
    this.bindings = [...this.bindings, binding];
    if (this.browser && !this.listening) {
      this.doc.addEventListener('keydown', this.onKeydown);
      this.listening = true;
    }
    return () => {
      this.bindings = this.bindings.filter((b) => b !== binding);
    };
  }

  /** Runs the first matching binding for a keydown event. Called by the document listener. */
  dispatch(event: KeyboardEvent): boolean {
    if (event.defaultPrevented || event.isComposing) return false;
    const path = event.composedPath();
    const first = path[0] ?? event.target;
    const target = first instanceof Element ? first : null;
    const editable = !!target && isEditable(target);
    const candidates = this.bindings
      .filter(
        (b) =>
          (!editable || b.allowInEditable) &&
          (!b.scope || (target !== null && (path.includes(b.scope) || b.scope.contains(target)))) &&
          matchAccelerator(event, b.accelerator, { apple: this.apple }),
      )
      .sort((a, b) => depth(b.scope) - depth(a.scope) || b.order - a.order);
    for (const binding of candidates) {
      if (binding.handler(event) !== false) {
        event.preventDefault();
        return true;
      }
    }
    return false;
  }
}

/** How deep an element is in the document (-1 for none), so inner scopes sort first. */
function depth(el: Element | null): number {
  let n = -1;
  for (let node: Node | null = el; node; node = node.parentNode) n++;
  return n;
}

const TITLE = $localize`:@@cpui.shortcuts-dialog.title:Keyboard Shortcuts`;
const SEARCH = $localize`:@@cpui.shortcuts-dialog.search:Search shortcuts`;
// Shared with CpuiPreferencesDialog: the same strings, translated once.
const EMPTY_TITLE = $localize`:@@cpui.preferences-dialog.empty-title:No Results Found`;
const EMPTY_DESCRIPTION = $localize`:@@cpui.preferences-dialog.empty-description:Try a different search`;

/** The shortcuts dialog's contents (CpuiShortcutsDialog). Internal. */
@Component({
  selector: 'cpui-shortcuts-dialog',
  imports: [
    CpuiToggleButton,
    CpuiSearchEntry,
    CpuiEntry,
    CpuiPreferencesGroup,
    CpuiBoxedList,
    CpuiActionRow,
    CpuiRowSuffix,
    CpuiStatusPage,
    CpuiShortcutLabel,
    CpuiToolbarView,
    CpuiTopBar,
    CpuiHeaderBar,
    CpuiHeaderBarTitle,
    CpuiClamp,
  ],
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'cpui-shortcuts-dialog' },
  template: `
    <!-- adw-shortcuts-dialog.ui: a toolbar view; the header bar's title widget is the search entry in a
         400px clamp, next to the dialog's close button. The dialog's title names it. -->
    <cpui-toolbar-view>
      <cpui-header-bar cpuiTopBar>
        <cpui-clamp cpuiHeaderBarTitle class="search" [maximumSize]="400">
          <cpui-search-entry (searchChanged)="search.set($event)" (stopSearch)="stopSearch(searchField.value())">
            <input #searchField cpui-entry type="search" [attr.aria-label]="searchLabel" [placeholder]="searchLabel" />
          </cpui-search-entry>
        </cpui-clamp>
      </cpui-header-bar>
      <cpui-clamp class="page">
        @if (!searching()) {
          @if (titled().length > 1) {
            <div class="navigation-box" role="group" [attr.aria-label]="title">
              @for (s of titled(); track s) {
                <button cpui-toggle-button [active]="selected() === s" (click)="toggle(s)">{{ s.title }}</button>
              }
            </div>
          }
          @for (group of shownGroups(); track group) {
            <cpui-preferences-group [title]="group.title ?? ''">
              @for (item of group.items; track item) {
                <cpui-action-row class="shortcut-row" [title]="item.title" [subtitle]="item.subtitle ?? ''">
                  <cpui-shortcut-label cpuiRowSuffix [accelerator]="item.accelerator" />
                </cpui-action-row>
              }
            </cpui-preferences-group>
          }
        } @else if (results().length) {
          <cpui-boxed-list>
            @for (item of results(); track item) {
              <cpui-action-row class="shortcut-row" [title]="item.title" [subtitle]="item.subtitle ?? ''">
                <cpui-shortcut-label cpuiRowSuffix [accelerator]="item.accelerator" />
              </cpui-action-row>
            }
          </cpui-boxed-list>
        } @else {
          <cpui-status-page iconName="edit-find-symbolic" [title]="emptyTitle" [description]="emptyDescription" compact />
        }
      </cpui-clamp>
    </cpui-toolbar-view>
  `,
})
export class CpuiShortcutsDialogContent {
  /** Shared stylesheets, added to the page once (decision 0071). */
  protected readonly __styles = __loadStyles(__CpuiShortcutsStyles);
  private readonly data = inject(CPUI_DIALOG_DATA) as { sections: () => readonly ShortcutsSection[] };
  protected readonly ref = inject(CpuiDialogRef);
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

  /**
   * Escape in the search field (adw-shortcuts-dialog.c stop_search_cb): with a search, the entry
   * clears it; without one, the dialog closes. The field takes Escape, so the dialog's own
   * Escape handling never sees it, and focus starts in the field.
   */
  protected stopSearch(text: string): void {
    if (text === '') this.ref.close();
  }
}


/**
 * Opens the shortcuts dialog (CpuiShortcutsDialog) with the registry's
 * sections, or the ones given.
 *
 * ```ts
 * inject(CpuiShortcutsDialogService).open();
 * ```
 *
 * As in CpuiApplication, Ctrl+? (⌘? on Apple systems) opens it once
 * `provideShortcutsDialog()` is in the app's providers, or after
 * `bindAccelerator()`.
 */
@Injectable({ providedIn: 'root' })
export class CpuiShortcutsDialogService {
  private readonly dialogs = inject(CpuiDialogService);
  private readonly registry = inject(CpuiShortcutRegistry);
  private current: CpuiDialogRef<void> | null = null;

  open(sections?: ShortcutsSection[], injector?: Injector): CpuiDialogRef<void> {
    if (this.current) return this.current;
    const ref = this.dialogs.open<void>(CpuiShortcutsDialogContent, {
      title: TITLE,
      contentWidth: 600,
      contentHeight: 640,
      data: { sections: sections ? () => sections : this.registry.sections },
      sheetClass: 'shortcuts',
      focus: 'input[type=search]',
      injector,
    });
    this.current = ref;
    ref.closed.subscribe(() => {
      if (this.current === ref) this.current = null;
    });
    return ref;
  }

  /**
   * Binds `<Primary>question` (Ctrl+?, ⌘? on Apple systems) to `open()`, as
   * adw-application.c does for `app.shortcuts`; also while a text field has
   * focus, since the combination types nothing. Returns the unbind function.
   */
  bindAccelerator(): () => void {
    return this.registry.bind('<Primary>question', () => void this.open(), { allowInEditable: true });
  }
}

/**
 * Makes Ctrl+? (⌘? on Apple systems) open the shortcuts dialog with the
 * registry's sections, as CpuiApplication does for apps with a shortcuts dialog.
 *
 * ```ts
 * bootstrapApplication(App, { providers: [provideCommonPointHealthCoreUI(), provideShortcutsDialog()] });
 * ```
 */
export function provideShortcutsDialog(): EnvironmentProviders {
  return provideEnvironmentInitializer(() => {
    inject(CpuiShortcutsDialogService).bindAccelerator();
  });
}
