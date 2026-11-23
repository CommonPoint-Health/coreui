// SPDX-License-Identifier: LGPL-3.0-or-later
// Derived from libadwaita src/adw-avatar.c (LGPL-2.1-or-later), used under LGPL-3.0-or-later.
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  ViewEncapsulation,
  afterRenderEffect,
  booleanAttribute,
  computed,
  inject,
  input,
  numberAttribute,
  signal,
  viewChild,
} from '@angular/core';
import { AdwIcon, IconName } from 'adwaita-clinical/icon';
import { __observeResize } from 'adwaita-clinical';

/** adw-avatar.c NUMBER_OF_COLORS */
const NUMBER_OF_COLORS = 14;

/**
 * The avatar colour (1–14) for a text, as libadwaita picks it:
 * `g_str_hash (text) % 14 + 1`, where g_str_hash is djb2 over the UTF-8
 * bytes as signed chars, in 32 bits. The same name gets the same colour as
 * on the GNOME desktop.
 */
export function avatarColorIndex(text: string): number {
  let h = 5381;
  for (const byte of new TextEncoder().encode(text)) {
    const signed = byte > 127 ? byte - 256 : byte;
    h = ((h << 5) + h + signed) >>> 0;
  }
  return (h % NUMBER_OF_COLORS) + 1;
}

/**
 * Initials as adw-avatar.c extract_initials_from_text: upper-cased, the
 * first character and the first character after the last space.
 */
export function avatarInitials(text: string): string {
  const t = text.toLocaleUpperCase().trim().normalize('NFC');
  if (!t) return '';
  const chars = [...t];
  let initials = chars[0]!;
  const last = t.lastIndexOf(' ');
  if (last >= 0) {
    const next = [...t.slice(last + 1)][0];
    if (next) initials += next;
  }
  return initials;
}

/**
 * A round avatar (AdwAvatar): an image, else initials, else an icon, on a
 * colour picked from the text like libadwaita does.
 *
 * ```html
 * <adw-avatar text="Ada Lovelace" showInitials [size]="48" />
 * <adw-avatar text="Grace Hopper" [src]="photoUrl" [size]="64" />
 * ```
 *
 * With `text` it is an image named "Avatar of <text>"; without, it is
 * decorative. Initials are scaled to fit the circle (adw-avatar.c
 * update_font_size). Without text the colour is gray (libadwaita picks a
 * random one; a fixed one keeps pages stable).
 */
@Component({
  selector: 'adw-avatar',
  exportAs: 'adwAvatar',
  imports: [AdwIcon],
  template: `
    @if (showImage()) {
      <img class="adw-avatar-image" [src]="src()" alt="" (error)="imageFailed.set(true)" />
    } @else if (initials()) {
      <span #initialsEl class="adw-avatar-initials" [style.font-size.px]="fontSize()">{{ initials() }}</span>
    } @else {
      <adw-icon class="adw-avatar-icon" [name]="iconName() ?? 'adw-avatar-default-symbolic'" />
    }
  `,
  styleUrl: './avatar.scss',
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'adw-avatar',
    '[class]': 'colorClass()',
    '[class.contrasted]': 'size() < 25',
    '[class.image]': 'showImage()',
    '[style.--ac-avatar-size.px]': 'size()',
    '[attr.role]': 'accessibleLabel() ? "img" : null',
    '[attr.aria-label]': 'accessibleLabel()',
    '[attr.aria-hidden]': 'accessibleLabel() ? null : "true"',
  },
})
export class AdwAvatar {
  private readonly destroyRef = inject(DestroyRef);

  /** The name: the colour, the initials and the accessible name come from it (AdwAvatar:text). */
  readonly text = input('');
  /** Size in px (AdwAvatar:size). */
  readonly size = input(32, { transform: numberAttribute });
  /** Show initials rather than the icon when there is no image (AdwAvatar:show-initials). */
  readonly showInitials = input(false, { transform: booleanAttribute });
  /** Image URL (AdwAvatar:custom-image); initials or the icon show if it fails to load. */
  readonly src = input<string | null>(null);
  /** Fallback icon (AdwAvatar:icon-name); defaults to adw-avatar-default-symbolic. */
  readonly iconName = input<IconName | null>(null);
  /** Accessible name; defaults to "Avatar of <text>". */
  readonly label = input<string | null>(null);

  protected readonly imageFailed = signal(false);
  protected readonly showImage = computed(() => !!this.src() && !this.imageFailed());
  protected readonly initials = computed(() => (this.showInitials() ? avatarInitials(this.text()) : ''));
  protected readonly colorClass = computed(() => {
    const text = this.text();
    return `color${text ? avatarColorIndex(text) : NUMBER_OF_COLORS}`;
  });
  protected readonly accessibleLabel = computed(() => {
    const text = this.text();
    return this.label() ?? (text ? $localize`:@@adw.avatar.label:Avatar of ${text}:name:` : null);
  });

  private readonly initialsEl = viewChild<ElementRef<HTMLElement>>('initialsEl');
  /** null until measured; then GTK's fitted size. */
  protected readonly fontSize = signal<number | null>(null);

  constructor() {
    // A new image URL gets a new chance to load.
    afterRenderEffect(() => {
      this.src();
      this.imageFailed.set(false);
    });
    // adw-avatar.c update_font_size: fit the initials in the largest square
    // inside the circle, less a padding that grows with the size. Re-fit when
    // their size changes for other reasons (font switch, user text spacing).
    let observer: ResizeObserver | null | undefined;
    this.destroyRef.onDestroy(() => observer?.disconnect());
    afterRenderEffect(() => {
      const el = this.initialsEl()?.nativeElement;
      this.size();
      this.initials();
      observer?.disconnect();
      if (!el) return;
      this.fit(el);
      if (typeof ResizeObserver !== 'undefined') {
        observer = __observeResize(el, () => this.fit(el), this.destroyRef);
      }
    });
  }

  private fit(el: HTMLElement): void {
    const size = this.size();
    const sqrSize = size / 1.4142;
    const padding = Math.max(size * 0.4 - 5, 0);
    const maxSize = sqrSize - padding;
    // Measure at a reference size with a normal line height, as GTK measures
    // the Pango layout (whose height is the line height) at the default size.
    // Important: a user style sheet that sets line height (WCAG 1.4.12 text
    // spacing) must not change the measurement, or the initials are sized too big.
    const { fontSize } = el.style;
    el.style.fontSize = '100px';
    el.style.setProperty('line-height', 'normal', 'important');
    const { width, height } = el.getBoundingClientRect();
    el.style.fontSize = fontSize;
    el.style.removeProperty('line-height');
    if (width <= 0) return;
    // GTK's size, capped so the initials stay inside the circle (1px off each
    // side): fonts with tall line metrics (OpenDyslexic) would otherwise come out
    // wider than the avatar and be clipped. Adwaita Sans never reaches the cap.
    const gtkSize = (height * maxSize) / width;
    const widthFit = (100 * (size - 2)) / width;
    this.fontSize.set(Math.max(0, Math.min(gtkSize, widthFit, maxSize)));
  }
}
