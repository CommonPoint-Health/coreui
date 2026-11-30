// SPDX-License-Identifier: LGPL-3.0-or-later
// Behaviour modelled on libadwaita src/adw-action-row.c and src/adw-preferences-row.c (LGPL-2.1-or-later), used under LGPL-3.0-or-later.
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
  numberAttribute,
} from '@angular/core';
import type { ControlValueAccessor } from '@angular/forms';
import { CpuiIcon, type IconName } from 'commonpoint-health-coreui/icon';
import { CPUI_LIST_ROW, CpuiListRowBase, ROW_ACTIVATOR, type RowSearchText } from './list-base';
import { __uniqueId as uniqueId, __loadStyles } from 'commonpoint-health-coreui';
import { __CpuiActionRowStyles } from './action-row-styles';
import { __CpuiListStyles } from './list-styles';

/** Content before the title (CpuiActionRow prefix). */
@Directive({ selector: '[cpuiRowPrefix]', host: { class: 'cpui-row-prefix' } })
export class CpuiRowPrefix {}

/** Content after the title (CpuiActionRow suffix), e.g. a switch or a button. */
@Directive({ selector: '[cpuiRowSuffix]', host: { class: 'cpui-row-suffix' } })
export class CpuiRowSuffix {}

/** Content below the title, across the row (CpuiActionRow:body, `.has-body`). */
@Directive({ selector: '[cpuiRowBody]', host: { class: 'cpui-row-body' } })
export class CpuiRowBody {}

/** Prefixes, icon and title / subtitle of an action row's header. Internal. */
export const ROW_TITLE = `
  <div class="prefixes"><ng-content select="[cpuiRowPrefix]" /></div>
  @if (iconName(); as icon) {
    <cpui-icon class="icon" [name]="icon" />
  }
  <div class="title">
    @if (title()) {
      <span class="title" [class.clamped]="titleLines() > 0"
            [class.selectable]="titleSelectable()"
            [style.-webkit-line-clamp]="titleLines() || null"
            [attr.title]="titleLines() > 0 ? title() : null" [id]="titleId">{{ title() }}</span>
    }
    @if (subtitle()) {
      <span class="subtitle" [class.clamped]="subtitleLines() > 0"
            [class.selectable]="subtitleSelectable()"
            [style.-webkit-line-clamp]="subtitleLines() || null"
            [attr.title]="subtitleLines() > 0 ? subtitle() : null" [id]="subtitleId">{{ subtitle() }}</span>
    }
  </div>
`;

/**
 * Title, subtitle, icon and styles shared by the action row and the rows
 * built on it (CpuiActionRow's properties). Internal.
 */
@Directive({
  host: {
    class: 'cpui-action-row',
    '[class.property]': 'property()',
    '[class.monospace]': 'monospace()',
    '[class.has-body]': 'bodies().length > 0',
    // An option is named by its content (title, then subtitle): a name from
    // the title alone would drop visible text (WCAG 2.5.3).
  },
})
export abstract class CpuiActionRowBase extends CpuiListRowBase {
  protected readonly titleId = uniqueId('cpui-row-title');
  protected readonly subtitleId = uniqueId('cpui-row-subtitle');

  /** The row's title (CpuiPreferencesRow:title). Plain text. */
  readonly title = input<string>('');
  /** Text below the title (CpuiActionRow:subtitle). */
  readonly subtitle = input<string>('');
  /** A symbolic icon before the title (CpuiActionRow:icon-name). */
  readonly iconName = input<IconName | null>(null);
  /** Lines after which the title is cut off with an ellipsis; 0 = no limit. */
  readonly titleLines = input(0, { transform: numberAttribute });
  /** Lines after which the subtitle is cut off with an ellipsis; 0 = no limit. */
  readonly subtitleLines = input(0, { transform: numberAttribute });
  /** Lets the title be selected with the pointer, to copy it (CpuiPreferencesRow:title-selectable). */
  readonly titleSelectable = input(false, { transform: booleanAttribute });
  /** Lets the subtitle be selected with the pointer (CpuiActionRow:subtitle-selectable). */
  readonly subtitleSelectable = input(false, { transform: booleanAttribute });
  /** Property row (`.property`): a small dimmed title over the value in the subtitle. */
  readonly property = input(false, { transform: booleanAttribute });
  /** With `property`: the value in the monospace font (`.monospace`). */
  readonly monospace = input(false, { transform: booleanAttribute });

  protected readonly bodies = contentChildren(CpuiRowBody);

  private readonly hasTitle = computed(() => !!this.title());
  private readonly hasSubtitle = computed(() => !!this.subtitle());

  labelId(): string | null {
    return this.hasTitle() ? this.titleId : null;
  }

  descriptionId(): string | null {
    return this.hasSubtitle() ? this.subtitleId : null;
  }

  /** @internal */
  override searchText(): RowSearchText {
    return { title: this.title(), subtitle: this.subtitle() };
  }
}

/**
 * The ControlValueAccessor plumbing of __CpuiValueAccessor, for the action rows that are form
 * controls (switch, spin and combo rows); they already extend CpuiActionRowBase, so they cannot extend it. Internal.
 */
@Directive()
export abstract class __CpuiValueActionRow<T> extends CpuiActionRowBase implements ControlValueAccessor {
  protected onChange: (value: T) => void = () => {};
  protected onTouched: () => void = () => {};

  abstract writeValue(value: T | null): void;

  registerOnChange(fn: (value: T) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  setDisabledState(disabled: boolean): void {
    this.formDisabled.set(disabled);
  }
}

/**
 * A row with a title, optional subtitle and icon, and widgets before and
 * after them (CpuiActionRow), usually in an `cpui-boxed-list`.
 *
 * ```html
 * <cpui-boxed-list>
 *   <cpui-action-row title="Allergies" subtitle="Penicillin" activatable (activated)="open()">
 *     <cpui-icon cpuiRowSuffix name="go-next-symbolic" />
 *   </cpui-action-row>
 *   <cpui-action-row title="Notify on critical results">
 *     <button cpui-switch cpuiRowSuffix cpuiActivatableWidget [(active)]="notify"></button>
 *   </cpui-action-row>
 * </cpui-boxed-list>
 * ```
 *
 * Unactivatable by default. `activatable` puts an activator over the row
 * (named by the title, described by the subtitle) that emits `activated`;
 * `href` makes it a link. A control marked `cpuiActivatableWidget` makes the
 * whole row click it instead. Controls in the prefix / suffix stay usable.
 */
@Component({
  selector: 'cpui-action-row',
  exportAs: 'cpuiActionRow',
  imports: [CpuiIcon],
  template: `${ROW_ACTIVATOR}
    <div class="content">
      <div class="header">
        ${ROW_TITLE}
        <div class="suffixes"><ng-content select="[cpuiRowSuffix]" /></div>
      </div>
      <ng-content select="[cpuiRowBody]" />
    </div>`,
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [{ provide: CPUI_LIST_ROW, useExisting: forwardRef(() => CpuiActionRow) }],
})
export class CpuiActionRow extends CpuiActionRowBase {
  /** Shared stylesheets, added to the page once (decision 0071). */
  protected readonly __styles = __loadStyles(__CpuiListStyles, __CpuiActionRowStyles);
  /** The row's value in a selectable list (defaults to the row itself). */
  readonly value = input<unknown>(undefined);

  protected override rowValue(): unknown {
    return this.value();
  }
}
