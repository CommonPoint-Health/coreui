// SPDX-License-Identifier: LGPL-3.0-or-later
// Behaviour modelled on libadwaita src/adw-status-page.c (LGPL-2.1-or-later), used under LGPL-3.0-or-later.
import {
  ChangeDetectionStrategy,
  Component,
  ViewEncapsulation,
  Directive,
  InjectionToken,
  type Signal,
  booleanAttribute,
  computed,
  contentChild,
  inject,
  input,
  numberAttribute,
} from '@angular/core';
import { AdwIcon, type IconName } from 'adwaita-clinical/icon';
import { AdwClamp } from 'adwaita-clinical/layout';
import { __uniqueId as uniqueId } from 'adwaita-clinical/list';
import { AdwSpinner } from 'adwaita-clinical/spinner';

/**
 * Internal: a container that wants status pages inside it compact provides
 * this (AdwSidebar does while empty, `_sidebars.scss` L248–250).
 */
export const STATUS_PAGE_COMPACT = new InjectionToken<Signal<boolean>>('adw.status-page-compact');

/**
 * An image or illustration shown in place of the status page's icon
 * (AdwStatusPage:paintable): an `<img>`, `<svg>` or `<picture>`. It is scaled
 * to fit the icon's square (128px, 96px when compact) as GtkImage does.
 * Upstream it is decorative (accessible role presentation): give an `<img>`
 * `alt=""` unless it adds information the title does not.
 */
@Directive({ selector: '[adwStatusPageImage]', host: { class: 'adw-status-page-image' } })
export class AdwStatusPageImage {}

/**
 * A page for empty, error or loading states (AdwStatusPage): a large dimmed
 * icon, a title, a description and optional content (buttons, links) below,
 * centred and clamped to 400px. It scrolls when it does not fit.
 *
 * ```html
 * <adw-status-page iconName="patient-search-symbolic" title="No Patients Found"
 *                  description="Try a different name or medical record number.">
 *   <button adw-button pill variant="suggested">New Search</button>
 * </adw-status-page>
 * ```
 *
 * `compact` uses smaller sizes (`.compact`); `spinner` shows a spinner in
 * place of the icon (`.spinner`). An element marked `adwStatusPageImage`
 * replaces the icon with an image or illustration. The title is a heading
 * (`headingLevel`).
 */
@Component({
  selector: 'adw-status-page',
  exportAs: 'adwStatusPage',
  imports: [AdwClamp, AdwIcon, AdwSpinner],
  template: `
    <div class="scrolled-window">
      <div class="toplevel">
        <!-- AdwClamp maximum-size 400 (adw-status-page.ui) -->
        <adw-clamp class="clamp" [maximumSize]="400">
          <div class="box">
            @if (spinner()) {
              <adw-spinner class="icon" [size]="64" decorative />
            } @else if (image()) {
              <div class="icon image"><ng-content select="[adwStatusPageImage]" /></div>
            } @else if (iconName(); as icon) {
              <adw-icon class="icon" [name]="icon" />
            }
            @if (title() || description()) {
              <div class="labels">
                @if (title()) {
                  <div class="title" role="heading" [attr.aria-level]="headingLevel()"
                       [class.title-1]="!isCompact() && !spinner()" [class.title-2]="isCompact() || spinner()"
                       [id]="titleId">{{ title() }}</div>
                }
                @if (description()) {
                  <p class="description body">{{ description() }}</p>
                }
              </div>
            }
            <ng-content />
          </div>
        </adw-clamp>
      </div>
    </div>
  `,
  styleUrl: './status-page.scss',
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'adw-status-page',
    role: 'group',
    '[class.compact]': 'isCompact()',
    '[class.spinner]': 'spinner()',
    '[attr.aria-labelledby]': 'title() ? titleId : null',
    '[attr.aria-busy]': 'spinner() ? "true" : null',
  },
})
export class AdwStatusPage {
  protected readonly titleId = uniqueId('adw-status-page-title');

  /** The image slot's element, if any (AdwStatusPage:paintable). */
  protected readonly image = contentChild(AdwStatusPageImage);

  /** The large icon (AdwStatusPage:icon-name). An `adwStatusPageImage` element takes its place. */
  readonly iconName = input<IconName | null>(null);
  /** The title, shown as a heading. */
  readonly title = input<string>('');
  /** Text below the title. */
  readonly description = input<string>('');
  /** Heading level of the title (1–6). */
  readonly headingLevel = input(2, { transform: numberAttribute });
  /** Smaller sizes, for status pages in small spaces (`.compact`). */
  readonly compact = input(false, { transform: booleanAttribute });
  private readonly contextCompact = inject(STATUS_PAGE_COMPACT, { optional: true });
  /** `compact`, or a container (an empty sidebar) asks for it. */
  protected readonly isCompact = computed(() => this.compact() || !!this.contextCompact?.());
  /** A spinner in place of the icon, for loading states (`.spinner`); sets aria-busy. */
  readonly spinner = input(false, { transform: booleanAttribute });
}
