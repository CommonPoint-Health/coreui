// SPDX-License-Identifier: LGPL-3.0-or-later
import { ChangeDetectionStrategy, Component, ViewEncapsulation } from '@angular/core';

/**
 * @internal `date-entry.scss`, added to the page once and shared by the components that
 * load it with `__loadStyles` (decision 0071). Renders nothing.
 */
@Component({
  selector: 'cpui-date-entry-styles',
  template: '',
  styleUrl: './date-entry.scss',
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class __CpuiDateEntryStyles {}
