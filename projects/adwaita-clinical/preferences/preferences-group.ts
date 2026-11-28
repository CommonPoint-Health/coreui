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
  __ADW_LIST as ADW_LIST,
  __ADW_LIST_ROW as ADW_LIST_ROW,
  type __AdwListHost as AdwListHost,
  type __AdwListRowBase as AdwListRowBase,
  type ListSelectionMode,
  __moveBetweenRows as moveBetweenRows,
} from 'adwaita-clinical/list';
import { __uniqueId as uniqueId, __loadStyles } from 'adwaita-clinical';
import { __AdwPreferencesStyles } from './preferences-styles';
import { __AdwActionRowStyles, __AdwListStyles, __AdwRowsStyles } from 'adwaita-clinical/list';

/** Content at the end of a preferences group's header (AdwPreferencesGroup:header-suffix). */
@Directive({ selector: '[adwHeaderSuffix]', host: { class: 'adw-header-suffix' } })
export class AdwHeaderSuffix {}

/**
 * A titled group of rows (AdwPreferencesGroup), usually in an
 * `adw-preferences-page`. Rows go straight in and are shown in a boxed list;
 * the group is a `group` named by its title and described by its description.
 *
 * ```html
 * <adw-preferences-group title="Notifications" description="How you are alerted to new results">
 *   <button adw-button flat adwHeaderSuffix>Reset</button>
 *   <adw-switch-row title="Critical results" [(active)]="critical" />
 *   <adw-switch-row title="Routine results" [(active)]="routine" />
 * </adw-preferences-group>
 * ```
 */
@Component({
  selector: 'adw-preferences-group',
  exportAs: 'adwPreferencesGroup',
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
        <ng-content select="[adwHeaderSuffix]" />
      </div>
    }
    <div class="adw-list" role="list"
         [class.boxed-list]="!separateRows()" [class.boxed-list-separate]="separateRows()"
         [hidden]="rows().length === 0"
         (keydown)="onKeydown($event)">
      <ng-content />
    </div>
  `,
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [{ provide: ADW_LIST, useExisting: forwardRef(() => AdwPreferencesGroup) }],
  host: {
    class: 'adw-preferences-group',
    role: 'group',
    '[attr.aria-labelledby]': 'title() ? titleId : null',
    '[attr.aria-describedby]': 'description() ? descriptionId : null',
  },
})
export class AdwPreferencesGroup implements AdwListHost {
  /** Shared stylesheets, added to the page once (decision 0071). */
  protected readonly __styles = __loadStyles(__AdwListStyles, __AdwActionRowStyles, __AdwRowsStyles, __AdwPreferencesStyles);
  protected readonly titleId = uniqueId('adw-preferences-group-title');
  protected readonly descriptionId = uniqueId('adw-preferences-group-description');

  /** The group's title. */
  readonly title = input<string>('');
  /** Text below the title. */
  readonly description = input<string>('');
  /** Each row as its own card (AdwPreferencesGroup:separate-rows, `.boxed-list-separate`). */
  readonly separateRows = input(false, { transform: booleanAttribute });

  private readonly suffixes = contentChildren(AdwHeaderSuffix);
  private readonly allRows = contentChildren(ADW_LIST_ROW, { descendants: true });
  /** The group's rows (not those nested in expander rows). */
  protected readonly rows = computed(() => this.allRows().filter((r) => r.list === this));
  protected readonly hasHeader = computed(() => !!this.title() || !!this.description() || this.suffixes().length > 0);

  // AdwListHost: a plain boxed list, never selectable.
  readonly selectionMode = signal<ListSelectionMode>('none').asReadonly();
  readonly isDisabled = signal(false).asReadonly();
  readonly tabStop = signal<AdwListRowBase | null>(null).asReadonly();

  isSelected(): boolean {
    return false;
  }

  rowClicked(): void {}

  protected onKeydown(event: KeyboardEvent): void {
    moveBetweenRows(event, this.rows());
  }
}
