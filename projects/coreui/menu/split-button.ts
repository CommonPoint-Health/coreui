// SPDX-License-Identifier: LGPL-3.0-or-later
// Behaviour modelled on libadwaita src/adw-split-button.c (LGPL-2.1-or-later), used under LGPL-3.0-or-later.
import {
  ChangeDetectionStrategy,
  Component,
  ViewEncapsulation,
  booleanAttribute,
  computed,
  input,
  output,
} from '@angular/core';
import { CpuiButton, type ButtonVariant } from 'commonpoint-health-coreui/button';
import { CpuiIcon, type IconName } from 'commonpoint-health-coreui/icon';
import { __uniqueId as uniqueId } from 'commonpoint-health-coreui';
import type { CpuiPopover } from 'commonpoint-health-coreui/popover';
import { CpuiTooltip } from 'commonpoint-health-coreui/tooltip';
import { CpuiMenuButton, type MenuButtonDirection } from './menu-button';
import type { CpuiPopoverMenu } from './popover-menu';

/**
 * A button with a menu button beside it (CpuiSplitButton): the main action,
 * plus related ones in a dropdown.
 *
 * ```html
 * <cpui-split-button label="Sign" [menu]="signOptions" (clicked)="sign()" />
 * <cpui-split-button iconName="printer-symbolic" aria-label="Print" [menu]="printOptions" (clicked)="print()" />
 * ```
 *
 * Role group; the main button is named by the label (or the host's
 * `aria-label`), the dropdown by `dropdownTooltip` ("More Options"), which
 * is also its tooltip. Takes `flat`, `variant` (suggested, destructive),
 * `opaque`, `disabled`, `canShrink` and the dropdown's `direction`.
 */
@Component({
  selector: 'cpui-split-button',
  exportAs: 'cpuiSplitButton',
  imports: [CpuiButton, CpuiIcon, CpuiMenuButton, CpuiTooltip],
  styleUrl: './split-button.scss',
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'cpui-split-button',
    role: 'group',
    '[attr.aria-labelledby]': 'ariaLabel() ? null : labelId',
    '[attr.aria-label]': 'ariaLabel()',
    '[class.flat]': 'flat()',
    '[class.suggested-action]': 'variant() === "suggested"',
    '[class.destructive-action]': 'variant() === "destructive"',
    '[class.opaque]': 'opaque()',
    '[class.image-button]': '!!iconName()',
    '[class.text-button]': '!!label()',
    '[class.disabled]': 'disabled()',
  },
  template: `
    <button
      cpui-button
      class="main"
      [flat]="flat()"
      [opaque]="inner() === 'opaque'"
      [variant]="variant() === 'destructive' ? 'destructive' : 'default'"
      [disabled]="disabled()"
      [attr.aria-label]="ariaLabel()"
      (click)="clicked.emit()"
    >
      @if (iconName()) {
        <cpui-icon [name]="iconName()!" />
      }
      @if (label()) {
        <span class="label" [id]="labelId" [class.can-shrink]="canShrink()" [attr.title]="canShrink() ? label() : null">{{
          label()
        }}</span>
      }
      <ng-content />
    </button>
    <div class="separator" aria-hidden="true"></div>
    <button
      cpui-menu-button
      [menu]="menu()"
      [popover]="popover()"
      [direction]="direction() === 'none' ? 'down' : direction()"
      [flat]="flat()"
      [opaque]="inner() === 'opaque'"
      [variant]="variant() === 'destructive' ? 'destructive' : 'default'"
      [disabled]="disabled()"
      [attr.aria-label]="dropdownTooltip()"
      [cpuiTooltip]="dropdownTooltip()"
    ></button>
  `,
})
export class CpuiSplitButton {
  /** The main button's text (CpuiSplitButton:label). */
  readonly label = input<string | null>(null);
  /** The main button's icon (CpuiSplitButton:icon-name); then give the host an `aria-label`. */
  readonly iconName = input<IconName | null>(null);
  /** Name of the main button when it has no label. */
  readonly ariaLabel = input<string | null>(null, { alias: 'aria-label' });
  /** Ellipsize the label when space is short (CpuiSplitButton:can-shrink). */
  readonly canShrink = input(false, { transform: booleanAttribute });
  /** The dropdown's menu (CpuiSplitButton:menu-model). */
  readonly menu = input<CpuiPopoverMenu | null>(null);
  /** A popover for the dropdown instead of a menu (CpuiSplitButton:popover). */
  readonly popover = input<CpuiPopover | null>(null);
  /** Where the dropdown opens (CpuiSplitButton:direction). Its arrow is pan-down for `none`. */
  readonly direction = input<MenuButtonDirection>('down');
  /** The dropdown's name and tooltip (CpuiSplitButton:dropdown-tooltip). */
  readonly dropdownTooltip = input($localize`:@@cpui.split-button.more-options:More Options`);
  readonly flat = input(false, { transform: booleanAttribute });
  readonly variant = input<ButtonVariant>('default');
  readonly opaque = input(false, { transform: booleanAttribute });
  readonly disabled = input(false, { transform: booleanAttribute });
  /** The main button was clicked (CpuiSplitButton::clicked). */
  readonly clicked = output<void>();

  protected readonly labelId = uniqueId('cpui-split-button-label');
  /** Suggested and opaque split buttons fill the whole box; the halves are opaque buttons on it. */
  protected readonly inner = computed(() =>
    this.variant() === 'suggested' || this.opaque() ? 'opaque' : 'plain',
  );
}
