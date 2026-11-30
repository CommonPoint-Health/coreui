// SPDX-License-Identifier: LGPL-3.0-or-later
// Behaviour modelled on GTK gtk/gtkdropdown.c (popup items) (LGPL-2.1-or-later), used under LGPL-3.0-or-later.
import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  InjectionToken,
  ViewEncapsulation,
  afterEveryRender,
  booleanAttribute,
  computed,
  contentChildren,
  inject,
  input,
  signal,
} from '@angular/core';
import { CpuiIcon, type IconName } from 'commonpoint-health-coreui/icon';
import { __uniqueId as uniqueId } from 'commonpoint-health-coreui';

/** What an option reports to: the dropdown or combo row it is in. Internal. */
export interface CpuiOptionParent {
  __optionClicked(option: CpuiOption): void;
  __optionHovered(option: CpuiOption): void;
}

export const CPUI_OPTION_PARENT = new InjectionToken<CpuiOptionParent>('CPUI_OPTION_PARENT');

/**
 * A choice in an `cpui-dropdown` or `cpui-combo-row` (an item of GtkDropDown's
 * model). Role option; the selected one shows a check mark (GTK).
 *
 * ```html
 * <cpui-option value="po">Oral</cpui-option>
 * <cpui-option [value]="route" label="IV push">IV push <span class="dimmed">over 2 min</span></cpui-option>
 * <cpui-option value="lab-pool" iconName="people-symbolic">Lab results pool</cpui-option>
 * ```
 *
 * `label` is the text shown on the button and matched by search and
 * typeahead; by default the option's text.
 */
@Component({
  selector: 'cpui-option',
  exportAs: 'cpuiOption',
  imports: [CpuiIcon],
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'cpui-option',
    role: 'option',
    '[id]': 'id',
    '[attr.aria-selected]': 'selected()',
    '[attr.aria-disabled]': 'disabled() ? "true" : null',
    '[class.active]': 'active()',
    '[hidden]': 'filteredOut()',
    '(click)': 'onClick()',
    '(pointerenter)': 'onPointerEnter($event)',
  },
  template: `
    @if (iconName(); as icon) {
      <cpui-icon class="option-icon" [name]="icon" />
    }
    <span class="label"
      ><span class="content" [hidden]="!!parts()"><ng-content /></span
      >@if (parts(); as p) {<span class="marked">{{ p[0] }}<strong>{{ p[1] }}</strong>{{ p[2] }}</span>}</span
    >
    <cpui-icon class="check" name="object-select-symbolic" [class.shown]="selected()" />
  `,
})
export class CpuiOption<T = unknown> {
  private readonly el = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly parent = inject(CPUI_OPTION_PARENT, { optional: true });

  /** The value the dropdown takes when this option is chosen. */
  readonly value = input<T>(undefined as T);
  /** Text for the button, search and typeahead; defaults to the option's text. */
  readonly label = input<string | null>(null);
  readonly disabled = input(false, { transform: booleanAttribute });
  /**
   * A leading icon, also shown on the option's chip in a multi combo (to tell
   * pools from people, say). Decorative: the label carries the meaning.
   */
  readonly iconName = input<IconName | null>(null);

  readonly id = uniqueId('cpui-option');
  /** Set by the parent. */
  readonly selected = signal(false);
  /** The active descendant (keyboard or pointer). Set by the parent. */
  readonly active = signal(false);
  /** Hidden by the search. Set by the parent. */
  readonly filteredOut = signal(false);
  /** Autocomplete: the matched part of the label, [start, end). Set by the parent. */
  readonly match = signal<[number, number] | null>(null);

  private readonly text = signal('');
  /** The text shown on the button and matched by search. */
  readonly displayLabel = computed(() => this.label() ?? this.text());
  /**
   * The label split around the match, shown with the match in bold. Only for
   * plain-text options (no `label` input), so the marked copy reads the same
   * as the hidden original.
   */
  protected readonly parts = computed<[string, string, string] | null>(() => {
    const range = this.match();
    if (!range || this.label() !== null) return null;
    const t = this.text();
    return [t.slice(0, range[0]), t.slice(range[0], range[1]), t.slice(range[1])];
  });

  constructor() {
    // The projected text, read after each render (it can change with bindings).
    afterEveryRender({
      read: () => {
        const text = this.el.querySelector(':scope > .label > .content')?.textContent?.replace(/\s+/g, ' ').trim() ?? '';
        if (text !== this.text()) this.text.set(text);
      },
    });
  }

  /** ActiveDescendantKeyManager / Highlightable. */
  setActiveStyles(): void {
    this.active.set(true);
  }

  setInactiveStyles(): void {
    this.active.set(false);
  }

  getLabel(): string {
    return this.displayLabel();
  }

  /** Scrolls the option into view in the list. */
  scrollIntoView(): void {
    this.el.scrollIntoView?.({ block: 'nearest' });
  }

  protected onClick(): void {
    if (!this.disabled()) this.parent?.__optionClicked(this as CpuiOption);
  }

  protected onPointerEnter(event: Event): void {
    if ((event as PointerEvent).pointerType === 'mouse' && !this.disabled()) this.parent?.__optionHovered(this as CpuiOption);
  }
}

/**
 * A titled group of options in an `cpui-dropdown` or `cpui-combo-row`: a
 * section of the list with a header (GtkDropDown:header-factory and
 * CpuiComboRow:header-factory over a GtkSectionModel). Role group, named by
 * its title; hidden while a search hides all its options.
 *
 * ```html
 * <cpui-option-section title="Recent">
 *   <cpui-option value="po">Oral</cpui-option>
 * </cpui-option-section>
 * ```
 */
@Component({
  selector: 'cpui-option-section',
  exportAs: 'cpuiOptionSection',
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'cpui-option-section',
    role: 'group',
    '[attr.aria-labelledby]': 'title() ? headerId : null',
    '[hidden]': 'empty()',
  },
  template: `
    @if (title()) {
      <div class="header heading" [id]="headerId">{{ title() }}</div>
    }
    <ng-content />
  `,
})
export class CpuiOptionSection {
  /** The section's header text. Without one the section only groups its options (no header, as GTK). */
  readonly title = input<string>('');

  protected readonly headerId = uniqueId('cpui-option-section');
  private readonly options = contentChildren(CpuiOption, { descendants: true });
  /** Every option is hidden by the search (GtkFilterListModel leaves the section empty). */
  protected readonly empty = computed(() => {
    const options = this.options();
    return options.length > 0 && options.every((o) => o.filteredOut());
  });
}
