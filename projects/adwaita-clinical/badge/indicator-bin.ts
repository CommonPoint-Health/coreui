// SPDX-License-Identifier: LGPL-3.0-or-later
// Behaviour modelled on libadwaita src/adw-indicator-bin.c (LGPL-2.1-or-later), used under LGPL-3.0-or-later.
import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  ViewEncapsulation,
  afterRenderEffect,
  booleanAttribute,
  computed,
  inject,
  input,
  numberAttribute,
  signal,
} from '@angular/core';
import { AdwIcon, type IconName } from 'adwaita-clinical/icon';
import { __uniqueId as uniqueId } from 'adwaita-clinical';

// adw-indicator-bin.c update_description
const NEEDS_ATTENTION = $localize`:@@adw.view-switcher.needs-attention:Attention requested.`;
const BADGE_MANY = $localize`:@@adw.view-switcher.badge-many:Has a badge: more than 999.`;
const badgeMany = (max: number) => $localize`:@@adw.indicator-bin.badge-many:Has a badge: more than ${max}:max:.`;
const badgeText = (n: number) => $localize`:@@adw.view-switcher.badge:Has a badge: ${n}:count:.`;

/** The text on a badge (adw-indicator-bin.c get_badge_text): "999+" above `max`, "" for 0. Internal. */
export function indicatorLabel(n: number, max = 999): string {
  return n > max ? `${max}+` : n > 0 ? String(n) : '';
}

/** What a screen reader hears about a badge (AdwIndicatorBin:description). Internal. */
export function indicatorDescription(n: number, needsAttention: boolean, max = 999): string {
  const badge = n > max ? (max === 999 ? BADGE_MANY : badgeMany(max)) : n > 0 ? badgeText(n) : '';
  return [badge, needsAttention ? NEEDS_ATTENTION : ''].filter(Boolean).join(' ');
}

const FOCUSABLE = 'button, a[href], input, select, textarea, [tabindex]:not([tabindex="-1"])';

/**
 * A dot or a number on the top end corner of its content (AdwIndicatorBin).
 *
 * ```html
 * <adw-indicator-bin [badgeNumber]="unread()" needsAttention>
 *   <button adw-button>In basket</button>
 * </adw-indicator-bin>
 * <adw-indicator-bin needsAttention>
 *   <button adw-button flat aria-label="Notifications"><adw-icon name="bell-symbolic" /></button>
 * </adw-indicator-bin>
 * ```
 *
 * A number shows when `badgeNumber` is above 0 (`max+` above `max`, 999 as in
 * libadwaita); `needsAttention` alone shows a dot, and turns a number the
 * accent colour. Nothing shows otherwise. The indicator itself is hidden from
 * assistive technology; its description ("Has a badge: 12.") is linked with
 * `aria-describedby` to the first focusable element inside, so a button keeps
 * its name and gains the count. Without one, describe the badge yourself.
 * `iconName` shows an icon as the content (the view switchers' use).
 */
@Component({
  selector: 'adw-indicator-bin',
  exportAs: 'adwIndicatorBin',
  imports: [AdwIcon],
  template: `
    @if (iconName(); as icon) {
      <adw-icon [name]="icon" />
    }
    <ng-content />
    @if (shown()) {
      <span class="indicator" aria-hidden="true">
        @if (label()) {
          <span class="label numeric">{{ label() }}</span>
        }
      </span>
    }
    @if (target() && description()) {
      <span class="visually-hidden" [id]="descriptionId">{{ description() }}</span>
    }
  `,
  styleUrl: './indicator-bin.scss',
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'adw-indicator-bin',
    '[class.badge]': '!!label()',
    // A badge wider than twice the child is centred on it (adw_indicator_bin_size_allocate).
    '[class.centered]': 'label().length >= 4',
    '[class.needs-attention]': 'needsAttention()',
  },
})
export class AdwIndicatorBin {
  private readonly el = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  protected readonly descriptionId = uniqueId('adw-indicator-bin-description');

  /** An icon as the content instead of projected content. */
  readonly iconName = input<IconName | null>(null);
  /** The number to show; 0 shows none (AdwIndicatorBin:badge). */
  readonly badgeNumber = input(0, { transform: numberAttribute });
  /** Draws the dot, or the number in the accent colour (AdwIndicatorBin:needs-attention). */
  readonly needsAttention = input(false, { transform: booleanAttribute });
  /** Numbers above this show as `max+`. */
  readonly max = input(999, { transform: numberAttribute });

  protected readonly label = computed(() => indicatorLabel(this.badgeNumber(), this.max()));
  protected readonly shown = computed(() => this.needsAttention() || this.badgeNumber() > 0);
  /** The screen-reader text for the indicator ("" when nothing shows). */
  readonly description = computed(() => indicatorDescription(this.badgeNumber(), this.needsAttention(), this.max()));

  /** The focusable element the description is linked to. */
  protected readonly target = signal<HTMLElement | null>(null);

  constructor() {
    afterRenderEffect(() => {
      const found = this.el.querySelector<HTMLElement>(FOCUSABLE);
      if (found !== this.target()) this.target.set(found);
      const target = this.target();
      if (!target) return;
      const ids = (target.getAttribute('aria-describedby') ?? '').split(/\s+/).filter((id) => id && id !== this.descriptionId);
      if (this.description()) ids.push(this.descriptionId);
      if (ids.length) target.setAttribute('aria-describedby', ids.join(' '));
      else target.removeAttribute('aria-describedby');
    });
  }
}
