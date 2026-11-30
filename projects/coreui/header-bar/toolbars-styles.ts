// SPDX-License-Identifier: LGPL-3.0-or-later
import { ChangeDetectionStrategy, Component, ViewEncapsulation } from '@angular/core';

/**
 * @internal `toolbars.scss` (libadwaita's %toolbar for header bars, toolbars, action bars and
 * search bars), added to the page once and shared by the components that load it with
 * `__loadStyles` (decision 0071). Renders nothing.
 */
@Component({
  selector: 'cpui-toolbars-styles',
  template: '',
  styleUrl: './toolbars.scss',
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class __CpuiToolbarsStyles {}
