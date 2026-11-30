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
import { type IconName } from 'commonpoint-health-coreui/icon';
import { CpuiClamp } from 'commonpoint-health-coreui/layout';
import {
  __CPUI_ROW_REGISTRY as CPUI_ROW_REGISTRY,
  type __CpuiListRowBase as CpuiListRowBase,
  type __CpuiRowRegistry as CpuiRowRegistry,
} from 'commonpoint-health-coreui/list';
import { __uniqueId as uniqueId, __loadStyles } from 'commonpoint-health-coreui';
import { __CpuiPreferencesStyles } from './preferences-styles';

/** A banner shown above a preferences page's scrolling content (CpuiPreferencesPage:banner). */
@Directive({ selector: '[cpuiPageBanner]', host: { class: 'cpui-page-banner' } })
export class CpuiPageBanner {}

/**
 * A scrolling page of preferences groups (CpuiPreferencesPage). The content is
 * clamped to a readable width and centred (CpuiClamp, 600 / 400). `title` names the page (for a
 * view switcher or dialog); `description` is shown at the top.
 *
 * ```html
 * <cpui-preferences-page title="Alerts" description="Changes apply to all your devices.">
 *   <cpui-preferences-group title="Notifications">…</cpui-preferences-group>
 *   <cpui-preferences-group title="Sounds">…</cpui-preferences-group>
 * </cpui-preferences-page>
 * ```
 *
 * The page scrolls itself: give it a height (e.g. inside a flex column).
 * In an `cpui-preferences-dialog`, `name` and `iconName` are what its view
 * switchers use.
 */
@Component({
  selector: 'cpui-preferences-page',
  exportAs: 'cpuiPreferencesPage',
  imports: [CpuiClamp],
  template: `
    <ng-content select="[cpuiPageBanner]" />
    <div class="scrolled-window">
      <cpui-clamp class="clamp">
        <div class="box">
          @if (description()) {
            <p class="description body" [class.centered]="descriptionCentered()" [id]="descriptionId">
              {{ description() }}
            </p>
          }
          <ng-content />
        </div>
      </cpui-clamp>
    </div>
  `,
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
  // Rows on the page, in its groups or in components' views, register here for the dialog's search.
  providers: [{ provide: CPUI_ROW_REGISTRY, useExisting: forwardRef(() => CpuiPreferencesPage) }],
  host: {
    class: 'cpui-preferences-page',
    role: 'group',
    '[attr.aria-label]': 'title() || null',
    '[attr.aria-describedby]': 'description() ? descriptionId : null',
  },
})
export class CpuiPreferencesPage implements CpuiRowRegistry {
  /** Shared stylesheets, added to the page once (decision 0071). */
  protected readonly __styles = __loadStyles(__CpuiPreferencesStyles);
  protected readonly descriptionId = uniqueId('cpui-preferences-page-description');
  /** @internal */
  readonly el = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

  /** The page's title (CpuiPreferencesPage:title): its accessible name, and what view switchers show. */
  readonly title = input<string>('');
  /** Identifies the page in a preferences dialog (CpuiPreferencesPage:name). */
  readonly name = input<string>('');
  /** A symbolic icon for view switchers (CpuiPreferencesPage:icon-name). */
  readonly iconName = input<IconName | null>(null);
  /** Text at the top of the page. */
  readonly description = input<string>('');
  /** Centre the description (CpuiPreferencesPage:description-centered). */
  readonly descriptionCentered = input(false, { transform: booleanAttribute });

  private readonly rowList = signal<readonly CpuiListRowBase[]>([]);
  /** @internal The rows on the page, in creation order (adw_preferences_page_get_rows). */
  readonly rows = this.rowList.asReadonly();

  /** @internal */
  register(row: CpuiListRowBase): () => void {
    this.rowList.update((rows) => [...rows, row]);
    return () => this.rowList.update((rows) => rows.filter((r) => r !== row));
  }
}
