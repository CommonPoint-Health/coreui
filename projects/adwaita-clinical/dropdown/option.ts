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
  inject,
  input,
  signal,
} from '@angular/core';
import { AdwIcon } from 'adwaita-clinical/icon';
import { __uniqueId as uniqueId } from 'adwaita-clinical';

/** What an option reports to: the dropdown or combo row it is in. Internal. */
export interface AdwOptionParent {
  __optionClicked(option: AdwOption): void;
  __optionHovered(option: AdwOption): void;
}

export const ADW_OPTION_PARENT = new InjectionToken<AdwOptionParent>('ADW_OPTION_PARENT');

/**
 * A choice in an `adw-dropdown` or `adw-combo-row` (an item of GtkDropDown's
 * model). Role option; the selected one shows a check mark (GTK).
 *
 * ```html
 * <adw-option value="po">Oral</adw-option>
 * <adw-option [value]="route" label="IV push">IV push <span class="dimmed">over 2 min</span></adw-option>
 * ```
 *
 * `label` is the text shown on the button and matched by search and
 * typeahead; by default the option's text.
 */
@Component({
  selector: 'adw-option',
  exportAs: 'adwOption',
  imports: [AdwIcon],
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'adw-option',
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
    <span class="label"><ng-content /></span>
    <adw-icon class="check" name="object-select-symbolic" [class.shown]="selected()" />
  `,
})
export class AdwOption<T = unknown> {
  private readonly el = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly parent = inject(ADW_OPTION_PARENT, { optional: true });

  /** The value the dropdown takes when this option is chosen. */
  readonly value = input<T>(undefined as T);
  /** Text for the button, search and typeahead; defaults to the option's text. */
  readonly label = input<string | null>(null);
  readonly disabled = input(false, { transform: booleanAttribute });

  readonly id = uniqueId('adw-option');
  /** Set by the parent. */
  readonly selected = signal(false);
  /** The active descendant (keyboard or pointer). Set by the parent. */
  readonly active = signal(false);
  /** Hidden by the search. Set by the parent. */
  readonly filteredOut = signal(false);

  private readonly text = signal('');
  /** The text shown on the button and matched by search. */
  readonly displayLabel = computed(() => this.label() ?? this.text());

  constructor() {
    // The projected text, read after each render (it can change with bindings).
    afterEveryRender({
      read: () => {
        const text = this.el.querySelector(':scope > .label')?.textContent?.replace(/\s+/g, ' ').trim() ?? '';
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
    if (!this.disabled()) this.parent?.__optionClicked(this as AdwOption);
  }

  protected onPointerEnter(event: Event): void {
    if ((event as PointerEvent).pointerType === 'mouse' && !this.disabled()) this.parent?.__optionHovered(this as AdwOption);
  }
}
