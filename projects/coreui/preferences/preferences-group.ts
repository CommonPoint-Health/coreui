// SPDX-License-Identifier: LGPL-3.0-or-later
// Behaviour modelled on libadwaita src/adw-preferences-group.c (LGPL-2.1-or-later), used under LGPL-3.0-or-later.
import {
  ChangeDetectionStrategy,
  Component,
  Directive,
  ViewEncapsulation,
  booleanAttribute,
  computed,
  contentChildren,
  forwardRef,
  input,
  signal,
} from '@angular/core';
import {
  __CPUI_LIST as CPUI_LIST,
  __CPUI_LIST_ROW as CPUI_LIST_ROW,
  type __CpuiListHost as CpuiListHost,
  type __CpuiListRowBase as CpuiListRowBase,
  type ListSelectionMode,
  __moveBetweenRows as moveBetweenRows,
} from 'commonpoint-health-coreui/list';
import { __uniqueId as uniqueId, __loadStyles } from 'commonpoint-health-coreui';
import { __CpuiPreferencesStyles } from './preferences-styles';
import { __CpuiActionRowStyles, __CpuiListStyles, __CpuiRowsStyles } from 'commonpoint-health-coreui/list';

/** Content at the end of a preferences group's header (CpuiPreferencesGroup:header-suffix). */
@Directive({ selector: '[cpuiHeaderSuffix]', host: { class: 'cpui-header-suffix' } })
export class CpuiHeaderSuffix {}

/**
 * A titled group of rows (CpuiPreferencesGroup), usually in an
 * `cpui-preferences-page`. Rows go straight in and are shown in a boxed list;
 * the group is a `group` named by its title and described by its description.
 *
 * ```html
 * <cpui-preferences-group title="Notifications" description="How you are alerted to new results">
 *   <button cpui-button flat cpuiHeaderSuffix>Reset</button>
 *   <cpui-switch-row title="Critical results" [(active)]="critical" />
 *   <cpui-switch-row title="Routine results" [(active)]="routine" />
 * </cpui-preferences-group>
 * ```
 */
@Component({
  selector: 'cpui-preferences-group',
  exportAs: 'cpuiPreferencesGroup',
  template: `
    @if (hasHeader()) {
      <div class="header" [class.single-line]="!description()">
        <div class="labels">
          @if (title()) {
            <span class="title heading" [id]="titleId">{{ title() }}</span>
          }
          @if (description()) {
            <span class="description body" [id]="descriptionId">{{ description() }}</span>
          }
        </div>
        <ng-content select="[cpuiHeaderSuffix]" />
      </div>
    }
    <div class="cpui-list" role="list"
         [class.boxed-list]="!separateRows()" [class.boxed-list-separate]="separateRows()"
         [hidden]="rows().length === 0"
         (keydown)="onKeydown($event)">
      <ng-content />
    </div>
  `,
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [{ provide: CPUI_LIST, useExisting: forwardRef(() => CpuiPreferencesGroup) }],
  host: {
    class: 'cpui-preferences-group',
    role: 'group',
    '[attr.aria-labelledby]': 'title() ? titleId : null',
    '[attr.aria-describedby]': 'description() ? descriptionId : null',
  },
})
export class CpuiPreferencesGroup implements CpuiListHost {
  /** Shared stylesheets, added to the page once (decision 0071). */
  protected readonly __styles = __loadStyles(__CpuiListStyles, __CpuiActionRowStyles, __CpuiRowsStyles, __CpuiPreferencesStyles);
  protected readonly titleId = uniqueId('cpui-preferences-group-title');
  protected readonly descriptionId = uniqueId('cpui-preferences-group-description');

  /** The group's title. */
  readonly title = input<string>('');
  /** Text below the title. */
  readonly description = input<string>('');
  /** Each row as its own card (CpuiPreferencesGroup:separate-rows, `.boxed-list-separate`). */
  readonly separateRows = input(false, { transform: booleanAttribute });

  private readonly suffixes = contentChildren(CpuiHeaderSuffix);
  private readonly allRows = contentChildren(CPUI_LIST_ROW, { descendants: true });
  /** The group's rows (not those nested in expander rows). */
  protected readonly rows = computed(() => this.allRows().filter((r) => r.list === this));
  protected readonly hasHeader = computed(() => !!this.title() || !!this.description() || this.suffixes().length > 0);

  // CpuiListHost: a plain boxed list, never selectable.
  readonly selectionMode = signal<ListSelectionMode>('none').asReadonly();
  readonly isDisabled = signal(false).asReadonly();
  readonly tabStop = signal<CpuiListRowBase | null>(null).asReadonly();

  isSelected(): boolean {
    return false;
  }

  rowClicked(): void {}

  protected onKeydown(event: KeyboardEvent): void {
    moveBetweenRows(event, this.rows());
  }
}
