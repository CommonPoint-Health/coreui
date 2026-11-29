// SPDX-License-Identifier: LGPL-3.0-or-later
// Behaviour modelled on libadwaita src/adw-preferences-page.c (LGPL-2.1-or-later), used under LGPL-3.0-or-later.
import {
  ChangeDetectionStrategy,
  Component,
  Directive,
  ElementRef,
  ViewEncapsulation,
  booleanAttribute,
  forwardRef,
  inject,
  input,
  signal,
} from '@angular/core';
import { type IconName } from 'adwaita-clinical/icon';
import { AdwClamp } from 'adwaita-clinical/layout';
import {
  __ADW_ROW_REGISTRY as ADW_ROW_REGISTRY,
  type __AdwListRowBase as AdwListRowBase,
  type __AdwRowRegistry as AdwRowRegistry,
} from 'adwaita-clinical/list';
import { __uniqueId as uniqueId, __loadStyles } from 'adwaita-clinical';
import { __AdwPreferencesStyles } from './preferences-styles';

/** A banner shown above a preferences page's scrolling content (AdwPreferencesPage:banner). */
@Directive({ selector: '[adwPageBanner]', host: { class: 'adw-page-banner' } })
export class AdwPageBanner {}

/**
 * A scrolling page of preferences groups (AdwPreferencesPage). The content is
 * clamped to a readable width and centred (AdwClamp, 600 / 400). `title` names the page (for a
 * view switcher or dialog); `description` is shown at the top.
 *
 * ```html
 * <adw-preferences-page title="Alerts" description="Changes apply to all your devices.">
 *   <adw-preferences-group title="Notifications">…</adw-preferences-group>
 *   <adw-preferences-group title="Sounds">…</adw-preferences-group>
 * </adw-preferences-page>
 * ```
 *
 * The page scrolls itself: give it a height (e.g. inside a flex column).
 * In an `adw-preferences-dialog`, `name` and `iconName` are what its view
 * switchers use.
 */
@Component({
  selector: 'adw-preferences-page',
  exportAs: 'adwPreferencesPage',
  imports: [AdwClamp],
  template: `
    <ng-content select="[adwPageBanner]" />
    <div class="scrolled-window">
      <adw-clamp class="clamp">
        <div class="box">
          @if (description()) {
            <p class="description body" [class.centered]="descriptionCentered()" [id]="descriptionId">
              {{ description() }}
            </p>
          }
          <ng-content />
        </div>
      </adw-clamp>
    </div>
  `,
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
  // Rows on the page, in its groups or in components' views, register here for the dialog's search.
  providers: [{ provide: ADW_ROW_REGISTRY, useExisting: forwardRef(() => AdwPreferencesPage) }],
  host: {
    class: 'adw-preferences-page',
    role: 'group',
    '[attr.aria-label]': 'title() || null',
    '[attr.aria-describedby]': 'description() ? descriptionId : null',
  },
})
export class AdwPreferencesPage implements AdwRowRegistry {
  /** Shared stylesheets, added to the page once (decision 0071). */
  protected readonly __styles = __loadStyles(__AdwPreferencesStyles);
  protected readonly descriptionId = uniqueId('adw-preferences-page-description');
  /** @internal */
  readonly el = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

  /** The page's title (AdwPreferencesPage:title): its accessible name, and what view switchers show. */
  readonly title = input<string>('');
  /** Identifies the page in a preferences dialog (AdwPreferencesPage:name). */
  readonly name = input<string>('');
  /** A symbolic icon for view switchers (AdwPreferencesPage:icon-name). */
  readonly iconName = input<IconName | null>(null);
  /** Text at the top of the page. */
  readonly description = input<string>('');
  /** Centre the description (AdwPreferencesPage:description-centered). */
  readonly descriptionCentered = input(false, { transform: booleanAttribute });

  private readonly rowList = signal<readonly AdwListRowBase[]>([]);
  /** @internal The rows on the page, in creation order (adw_preferences_page_get_rows). */
  readonly rows = this.rowList.asReadonly();

  /** @internal */
  register(row: AdwListRowBase): () => void {
    this.rowList.update((rows) => [...rows, row]);
    return () => this.rowList.update((rows) => rows.filter((r) => r !== row));
  }
}
