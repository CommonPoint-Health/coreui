// SPDX-License-Identifier: LGPL-3.0-or-later
// Behaviour modelled on libadwaita src/adw-link-row.c (LGPL-2.1-or-later), used under LGPL-3.0-or-later.
import {
  ChangeDetectionStrategy,
  Component,
  ViewEncapsulation,
  computed,
  forwardRef,
  inject,
  input,
  output,
  booleanAttribute,
} from '@angular/core';
import { DOCUMENT } from '@angular/common';
import { CpuiIcon, type IconName } from 'commonpoint-health-coreui/icon';
import { CpuiActionRowBase, ROW_TITLE } from './action-row';
import { CPUI_LIST_ROW } from './list-base';
import { __uniqueId as uniqueId, __loadStyles, __twoWay } from 'commonpoint-health-coreui';
import { __CpuiActionRowStyles } from './action-row-styles';
import { __CpuiListStyles } from './list-styles';

const NEW_TAB = $localize`:@@cpui.link-row.new-tab:Opens in a new tab`;

/** The URI's scheme in lower case ("https", "mailto"), or null (g_uri_peek_scheme). */
function scheme(uri: string): string | null {
  return /^([a-z][a-z0-9+.-]*):/i.exec(uri)?.[1]?.toLowerCase() ?? null;
}

/** The URI with its escapes decoded, for the tooltip (g_uri_unescape_string). */
function unescape(uri: string): string {
  try {
    return decodeURI(uri);
  } catch {
    return uri;
  }
}

/**
 * An action row that opens a link (CpuiLinkRow), with an external-link icon
 * after the title (a mail icon for `mailto:` links).
 *
 * ```html
 * <cpui-boxed-list>
 *   <cpui-link-row title="Dosing guideline" subtitle="Formulary" uri="https://example.org/dosing" />
 *   <cpui-link-row title="Pharmacy" uri="mailto:pharmacy@example.org" />
 * </cpui-boxed-list>
 * ```
 *
 * The row is a real link (`<a href>` over the row, named by the title), so the
 * browser's own link context menu gives "Open Link" and "Copy Link Address"
 * (GTK's menu on the row). Links open in a new tab (`target`, default `_blank`,
 * not for `mailto:`); that is announced in the link's description. The tooltip
 * is the address. `activateLink` is emitted first: call `preventDefault()` on
 * the event to handle the link yourself (GTK's `activate-link` returning TRUE);
 * otherwise the browser follows it and `visited` becomes true.
 */
@Component({
  selector: 'cpui-link-row',
  exportAs: 'cpuiLinkRow',
  imports: [CpuiIcon],
  template: `
    @if (showActivator()) {
      <a class="cpui-row-activator"
         [attr.href]="isDisabled() ? null : uri()"
         [attr.target]="isDisabled() ? null : linkTarget()"
         [attr.rel]="linkTarget() === '_blank' ? 'noopener noreferrer' : null"
         [attr.role]="isDisabled() ? 'link' : null"
         [attr.aria-disabled]="isDisabled() ? 'true' : null"
         [attr.aria-labelledby]="labelId()"
         [attr.aria-describedby]="linkDescription()"
         (click)="onLinkClick($event)"></a>
    }
    <div class="content">
      <div class="header">
        ${ROW_TITLE}
        <div class="suffixes">
          <ng-content select="[cpuiRowSuffix]" />
          <cpui-icon class="link-icon" [name]="icon()" />
        </div>
      </div>
      <ng-content select="[cpuiRowBody]" />
    </div>
    @if (linkTarget() === '_blank') {
      <span class="visually-hidden" [id]="newTabId">{{ newTabText }}</span>
    }`,
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [{ provide: CPUI_LIST_ROW, useExisting: forwardRef(() => CpuiLinkRow) }],
  host: {
    class: 'cpui-link-row link',
    '[class.visited]': 'visitedState()',
    '[attr.title]': 'tooltip()',
  },
})
export class CpuiLinkRow extends CpuiActionRowBase {
  /** Shared stylesheets, added to the page once (decision 0071). */
  protected readonly __styles = __loadStyles(__CpuiListStyles, __CpuiActionRowStyles);
  private readonly document = inject(DOCUMENT);
  protected override readonly alwaysActivatable = true;
  protected readonly newTabId = uniqueId('cpui-link-row-new-tab');
  protected readonly newTabText = NEW_TAB;

  /** The address the row opens (CpuiLinkRow:uri). */
  readonly uri = input<string>('');
  /** Where the link opens; default `_blank` (a new tab), or the same tab for `mailto:` links. */
  readonly target = input<string | null>(null);
  /** The link has been opened (CpuiLinkRow:visited); set when the row opens it. */
  readonly visited = input(false, { transform: booleanAttribute });
  readonly visitedChange = output<boolean>();
  /** Current `visited`: follows the input; `set()` changes it from code and emits `visitedChange`. */
  readonly visitedState = __twoWay(this.visited, this.visitedChange);
  /**
   * The link is about to be opened (CpuiLinkRow::activate-link). Call
   * `preventDefault()` on the event to handle it instead of the browser.
   */
  readonly activateLink = output<Event>();

  protected readonly isMail = computed(() => scheme(this.uri()) === 'mailto');
  /** adw_link_row_set_uri: a mail icon for mailto:, else the external-link icon. */
  protected readonly icon = computed<IconName>(() =>
    this.isMail() ? 'cpui-mail-send-symbolic' : 'cpui-external-link-symbolic',
  );
  protected readonly linkTarget = computed(() => this.target() ?? (this.isMail() ? null : '_blank'));
  protected readonly tooltip = computed(() => (this.uri() ? unescape(this.uri()) : null));
  protected readonly linkDescription = computed(() => {
    const ids = [this.descriptionId(), this.linkTarget() === '_blank' ? this.newTabId : null].filter(Boolean);
    return ids.length ? ids.join(' ') : null;
  });

  protected onLinkClick(event: MouseEvent): void {
    if (this.isDisabled()) {
      event.preventDefault();
      return;
    }
    this.activated.emit();
    this.activateLink.emit(event);
    if (!event.defaultPrevented) this.visitedState.set(true);
  }

  /**
   * Opens the link as activating the row does: in a selectable list (no
   * link element) or when called from code.
   */
  override activate(): void {
    if (this.isDisabled()) return;
    const link = this.element.querySelector<HTMLAnchorElement>(':scope > a.cpui-row-activator');
    if (link) {
      link.click();
      return;
    }
    this.activated.emit();
    const event = new Event('activate-link', { cancelable: true });
    this.activateLink.emit(event);
    if (event.defaultPrevented || !this.uri()) return;
    this.document.defaultView?.open(this.uri(), this.linkTarget() ?? '_self', 'noopener');
    this.visitedState.set(true);
  }
}
