// SPDX-License-Identifier: LGPL-3.0-or-later
import { ChangeDetectionStrategy, Component, ViewEncapsulation } from '@angular/core';

/**
 * @internal `header-bar.scss`, added to the page once and shared by the components that
 * load it with `__loadStyles` (decision 0071). Renders nothing.
 */
@Component({
  selector: 'cpui-header-bar-styles',
  template: '',
  styleUrl: './header-bar.scss',
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class __CpuiHeaderBarStyles {}
