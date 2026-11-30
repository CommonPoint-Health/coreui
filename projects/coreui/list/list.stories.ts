// SPDX-License-Identifier: LGPL-3.0-or-later
import { ChangeDetectionStrategy, Component, afterNextRender, viewChild } from '@angular/core';
import type { Meta, StoryObj } from '@storybook/angular-vite';
import { moduleMetadata } from '@storybook/angular-vite';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { CpuiButton } from 'commonpoint-health-coreui/button';
import { CpuiCheck } from 'commonpoint-health-coreui/check';
import { CpuiIcon } from 'commonpoint-health-coreui/icon';
import { CpuiDropTarget } from 'commonpoint-health-coreui';
import { expect, waitFor } from 'storybook/test';
import { CpuiSwitch } from 'commonpoint-health-coreui/switch';
import { CpuiActionRow, CpuiRowBody, CpuiRowPrefix, CpuiRowSuffix } from './action-row';
import { CpuiBoxedList, CpuiListBox } from './list';
import { CpuiActivatableWidget } from './list-base';
import { CpuiListBoxRow } from './row';
import { CpuiOption } from 'commonpoint-health-coreui/dropdown';
import { CpuiButtonRow } from './button-row';
import { CpuiComboRow } from './combo-row';
import { CpuiEntryRow, CpuiPasswordEntryRow } from './entry-row';
import { CpuiExpanderRow } from './expander-row';
import { CpuiSpinRow } from './spin-row';
import { CpuiSwitchRow } from './switch-row';
import { CpuiLinkRow } from './link-row';
import { CpuiListHeader } from './list-header';

/** A combo row with its list open on render, for screenshots. */
@Component({
  selector: 'cpui-combo-row-shown',
  imports: [CpuiBoxedList, CpuiComboRow, CpuiOption],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <cpui-boxed-list>
      <cpui-combo-row title="Route" value="iv" searchEnabled>
        <cpui-option value="po">Oral</cpui-option>
        <cpui-option value="iv">Intravenous</cpui-option>
        <cpui-option value="sc">Subcutaneous</cpui-option>
      </cpui-combo-row>
    </cpui-boxed-list>
  `,
})
class ComboRowShown {
  private readonly row = viewChild.required(CpuiComboRow);
  constructor() {
    afterNextRender(() => this.row().activate());
  }
}

const page = 'padding: 16px; display: grid; gap: 24px; max-inline-size: 36em';
const label = 'class="heading" style="margin: 0 0 6px"';

const meta: Meta<CpuiBoxedList> = {
  title: 'Lists/Boxed list',
  component: CpuiBoxedList,
  tags: ['autodocs'],
  decorators: [
    moduleMetadata({
      imports: [
        ReactiveFormsModule,
        CpuiBoxedList,
        CpuiListBox,
        CpuiListBoxRow,
        CpuiActionRow,
        CpuiRowPrefix,
        CpuiRowSuffix,
        CpuiRowBody,
        CpuiActivatableWidget,
        CpuiSwitch,
        CpuiCheck,
        CpuiButton,
        CpuiIcon,
        CpuiButtonRow,
        CpuiComboRow,
        CpuiOption,
        ComboRowShown,
        CpuiSwitchRow,
        CpuiEntryRow,
        CpuiPasswordEntryRow,
        CpuiSpinRow,
        CpuiExpanderRow,
        CpuiLinkRow,
        CpuiListHeader,
        CpuiDropTarget,
      ],
    }),
  ],
  parameters: {
    docs: {
      description: {
        component:
          'Import from `commonpoint-health-coreui/list`. `cpui-boxed-list` (`.boxed-list`, `separate` → ' +
          '`.boxed-list-separate`) and `cpui-list-box` (plain list: `separators`, `richList`) hold rows: ' +
          '`cpui-action-row` (title, subtitle, icon, `cpuiRowPrefix` / `cpuiRowSuffix` / `cpuiRowBody` content) or ' +
          '`cpui-list-box-row` (any content). `selectionMode="none"` (default) is a `list`; rows may hold ' +
          'controls; `activatable` rows get an activator (`activated`, or a link with `href`); ' +
          '`cpuiActivatableWidget` makes a click on the row click that control. Up / Down / Home / End move ' +
          'between activatable rows. `single` / `browse` / `multiple` make an APG listbox with `[(value)]` or ' +
          'Angular forms; options hold no controls; a click selects and activates (`activateOnSingleClick`, on; off, a double click activates). Specialised rows: `cpui-button-row`, `cpui-switch-row` ' +
          '(`[(active)]`), `cpui-entry-row` / `cpui-password-entry-row` (`[(text)]`, floating title, apply button), ' +
          '`cpui-spin-row` (`[(value)]`) and `cpui-expander-row` (`[(expanded)]`, nested rows); the value rows ' +
          'work with Angular forms. Entry, password entry, spin and combo rows take `readonly`: the value shows ' +
          'and can be focused, but not changed (a combo row\'s list stays closed). `cpui-link-row` (`uri`, `[(visited)]`, `activateLink`) opens a link, in a new tab ' +
          'unless it is `mailto:`. `cpui-list-header` (`headingLevel`) heads a section of an `cpui-list-box`. Rows built on ' +
          'the action row take `titleSelectable` / `subtitleSelectable`; spin rows take `parse` / `format`. ' +
          'Harnesses: `commonpoint-health-coreui/list/testing`.',
      },
    },
  },
};
export default meta;

type Story = StoryObj<CpuiBoxedList>;

export const BoxedList: Story = {
  render: () => ({
    template: `
      <div class="background" style="${page}">
        <div>
          <h2 ${label}>Boxed list</h2>
          <cpui-boxed-list>
            <cpui-action-row title="Lab results" subtitle="3 new since yesterday" activatable>
              <cpui-icon cpuiRowSuffix name="go-next-symbolic" />
            </cpui-action-row>
            <cpui-action-row title="Notify on critical results" subtitle="Also when the chart is closed">
              <button cpui-switch cpuiRowSuffix cpuiActivatableWidget [active]="true"></button>
            </cpui-action-row>
            <cpui-action-row title="Include inactive orders">
              <input type="checkbox" cpui-check cpuiRowPrefix cpuiActivatableWidget />
            </cpui-action-row>
            <cpui-action-row title="Care team" subtitle="4 members">
              <button cpui-button flat cpuiRowSuffix>Edit</button>
            </cpui-action-row>
            <cpui-action-row title="Discharge summary" subtitle="Not available yet" activatable disabled />
          </cpui-boxed-list>
        </div>
        <div>
          <h2 ${label}>Separate</h2>
          <cpui-boxed-list separate>
            <cpui-action-row title="Morning round" subtitle="Ward 4B" activatable />
            <cpui-action-row title="Afternoon round" subtitle="Ward 2A" activatable />
          </cpui-boxed-list>
        </div>
        <div class="osd" style="padding: 12px; border-radius: 12px">
          <cpui-boxed-list>
            <cpui-action-row title="On an OSD surface" activatable />
            <cpui-action-row title="Second row" activatable />
          </cpui-boxed-list>
        </div>
      </div>`,
  }),
};

export const ActionRows: Story = {
  render: () => ({
    template: `
      <div class="background" style="${page}">
        <cpui-boxed-list>
          <cpui-action-row title="Title only" />
          <cpui-action-row title="Title and subtitle" subtitle="The subtitle is smaller and dimmed" />
          <cpui-action-row title="With an icon" subtitle="iconName" iconName="heart-symbolic" />
          <cpui-action-row title="Link row" subtitle='href="#"' href="#" activatable>
            <cpui-icon cpuiRowSuffix name="go-next-symbolic" />
          </cpui-action-row>
          <cpui-action-row title="A long title that is cut off after one line because titleLines is set to one"
                          titleLines="1"
                          subtitle="A long subtitle that wraps onto several lines, as GTK wraps labels by word and character, until subtitleLines cuts it off after the second line"
                          subtitleLines="2" />
          <cpui-action-row title="Medical record number" subtitle="0042-7781-55" property monospace subtitleSelectable />
          <cpui-action-row title="Attending" subtitle="Dr. Imani Okafor" property />
          <cpui-action-row title="With a body" subtitle="Content below the title">
            <p cpuiRowBody class="body" style="margin: 0">
              The body spans the row under the header (CpuiActionRow:body).
            </p>
          </cpui-action-row>
        </cpui-boxed-list>
      </div>`,
  }),
};

export const Selection: Story = {
  render: () => ({
    props: { ward: 'b', wards: ['a', 'c'] },
    template: `
      <div class="background" style="${page}">
        <div>
          <h2 ${label} id="sel-single">Single (selection follows focus)</h2>
          <cpui-boxed-list selectionMode="single" [(value)]="ward" aria-labelledby="sel-single">
            <cpui-action-row value="a" title="Ward 4A" subtitle="Cardiology" />
            <cpui-action-row value="b" title="Ward 4B" subtitle="Cardiology" />
            <cpui-action-row value="c" title="Ward 2A" subtitle="Closed" disabled />
            <cpui-action-row value="d" title="Ward 2B" subtitle="Oncology" />
          </cpui-boxed-list>
        </div>
        <div>
          <h2 ${label} id="sel-multi">Multiple (Ctrl / Shift, Space toggles)</h2>
          <cpui-boxed-list selectionMode="multiple" separate [(value)]="wards" aria-labelledby="sel-multi">
            <cpui-action-row value="a" title="Ward 4A" />
            <cpui-action-row value="b" title="Ward 4B" />
            <cpui-action-row value="c" title="Ward 2A" />
          </cpui-boxed-list>
        </div>
      </div>`,
  }),
};

export const PlainList: Story = {
  render: () => ({
    props: { unit: 'icu' },
    template: `
      <div class="background" style="${page}">
        <div>
          <h2 ${label}>Separators</h2>
          <cpui-list-box separators>
            <cpui-action-row title="Heart rate" subtitle="72 bpm" property />
            <cpui-action-row title="Blood pressure" subtitle="118 / 76 mmHg" property />
            <cpui-action-row title="SpO₂" subtitle="98 %" property />
          </cpui-list-box>
        </div>
        <div>
          <h2 ${label} id="plain-unit">Rich list, single selection</h2>
          <cpui-list-box richList selectionMode="browse" [(value)]="unit" aria-labelledby="plain-unit">
            <cpui-list-box-row value="icu">Intensive care</cpui-list-box-row>
            <cpui-list-box-row value="ed">Emergency department</cpui-list-box-row>
            <cpui-list-box-row value="ped">Paediatrics</cpui-list-box-row>
          </cpui-list-box>
        </div>
      </div>`,
  }),
};

export const ButtonRows: Story = {
  render: () => ({
    template: `
      <div class="background" style="${page}">
        <cpui-boxed-list>
          <cpui-button-row title="Add Allergy" startIconName="list-add-symbolic" />
        </cpui-boxed-list>
        <cpui-boxed-list>
          <cpui-button-row title="Sign Order" variant="suggested" />
        </cpui-boxed-list>
        <cpui-boxed-list>
          <cpui-button-row title="Discontinue Medication" variant="destructive" endIconName="go-next-symbolic" />
        </cpui-boxed-list>
        <cpui-boxed-list>
          <cpui-action-row title="Order set" subtitle="Sepsis bundle" />
          <cpui-button-row title="Add Order" startIconName="list-add-symbolic" />
          <cpui-button-row title="Not available" disabled />
        </cpui-boxed-list>
      </div>`,
  }),
};

export const ValueRows: Story = {
  render: () => ({
    props: { notify: true, name: '', room: '4B', dose: 250 },
    template: `
      <div class="background" style="${page}">
        <cpui-boxed-list>
          <cpui-switch-row title="Notify on critical results" subtitle="Also when the chart is closed" [(active)]="notify" />
          <cpui-switch-row title="Disabled switch row" disabled />
        </cpui-boxed-list>
        <cpui-boxed-list>
          <cpui-entry-row title="Preferred name" [(text)]="name" autocomplete="nickname" />
          <cpui-entry-row title="Room" showApplyButton [(text)]="room" />
          <cpui-entry-row title="Medical record number" text="0042-7781-55" monospace [editable]="false" />
          <cpui-password-entry-row title="Password" autocomplete="current-password" />
          <cpui-entry-row title="Disabled" text="Locked" disabled />
        </cpui-boxed-list>
        <cpui-boxed-list>
          <cpui-spin-row title="Dose" subtitle="mg" [min]="0" [max]="1000" [step]="50" [(value)]="dose" />
          <cpui-spin-row title="Disabled" [value]="3" disabled />
        </cpui-boxed-list>
      </div>`,
  }),
};

/** Touched controls that fail validation, so the rows show as invalid on render. */
function touched<T>(control: FormControl<T>): FormControl<T> {
  control.markAsTouched();
  return control;
}

export const InvalidRows: Story = {
  render: () => ({
    props: {
      consent: touched(new FormControl(false, { nonNullable: true, validators: Validators.requiredTrue })),
      name: touched(new FormControl('', { nonNullable: true, validators: Validators.required })),
      password: touched(new FormControl('', { nonNullable: true, validators: Validators.required })),
      dose: touched(new FormControl<number | null>(1200, Validators.max(1000))),
      route: touched(new FormControl<string | null>(null, Validators.required)),
    },
    template: `
      <div class="background" style="${page}">
        <cpui-boxed-list>
          <cpui-switch-row title="Consent recorded" [formControl]="consent" />
          <cpui-entry-row title="Preferred name" [formControl]="name" />
          <cpui-password-entry-row title="Password" [formControl]="password" />
          <cpui-spin-row title="Dose" subtitle="mg, at most 1000" [min]="0" [max]="2000" [step]="50" [formControl]="dose" />
          <cpui-combo-row title="Route" [formControl]="route">
            <cpui-option value="po">Oral</cpui-option>
            <cpui-option value="iv">Intravenous</cpui-option>
          </cpui-combo-row>
        </cpui-boxed-list>
      </div>`,
  }),
};

/** Read-only rows: the value shows and can be focused and copied, but not changed. */
export const ReadonlyRows: Story = {
  render: () => ({
    props: { room: '4B', password: 'hunter2', dose: 250, route: 'iv' },
    template: `
      <div class="background" style="${page}">
        <cpui-boxed-list>
          <cpui-entry-row title="Room" readonly [(text)]="room" />
          <cpui-password-entry-row title="Password" readonly [(text)]="password" />
          <cpui-spin-row title="Dose" subtitle="mg" [min]="0" [max]="1000" [step]="50" readonly [(value)]="dose" />
          <cpui-combo-row title="Route" readonly [(value)]="route">
            <cpui-option value="po">Oral</cpui-option>
            <cpui-option value="iv">Intravenous</cpui-option>
          </cpui-combo-row>
        </cpui-boxed-list>
      </div>`,
  }),
};

export const ExpanderRows: Story = {
  render: () => ({
    template: `
      <div class="background" style="${page}">
        <cpui-boxed-list>
          <cpui-expander-row title="Vital signs" subtitle="Last taken 08:00" [expanded]="true" iconName="heart-symbolic">
            <cpui-action-row title="Heart rate" subtitle="72 bpm" property />
            <cpui-action-row title="Temperature" subtitle="36.8 °C" property />
          </cpui-expander-row>
          <cpui-expander-row title="Collapsed" subtitle="Two nested rows">
            <cpui-action-row title="Hidden one" />
            <cpui-action-row title="Hidden two" />
          </cpui-expander-row>
          <cpui-expander-row title="Reminders" showEnableSwitch [expanded]="true">
            <cpui-switch-row title="Daily summary" />
          </cpui-expander-row>
        </cpui-boxed-list>
        <cpui-boxed-list separate>
          <cpui-expander-row title="Separate, expanded" [expanded]="true">
            <cpui-action-row title="Nested" />
          </cpui-expander-row>
          <cpui-expander-row title="Separate, collapsed">
            <cpui-action-row title="Nested" />
          </cpui-expander-row>
        </cpui-boxed-list>
      </div>`,
  }),
};

export const ComboRows: Story = {
  render: () => ({
    template: `
      <div class="background" style="${page}; padding-block-end: 220px">
        <cpui-boxed-list>
          <cpui-combo-row title="Route" value="iv">
            <cpui-option value="po">Oral</cpui-option>
            <cpui-option value="iv">Intravenous</cpui-option>
            <cpui-option value="sc">Subcutaneous</cpui-option>
          </cpui-combo-row>
          <cpui-combo-row title="Unit" useSubtitle value="ml">
            <cpui-option value="mg">mg</cpui-option>
            <cpui-option value="ml">mL</cpui-option>
          </cpui-combo-row>
          <cpui-combo-row title="Frequency" subtitle="How often" value="q6h" iconName="alarm-clock-symbolic">
            <cpui-option value="q4h">Every 4 hours</cpui-option>
            <cpui-option value="q6h">Every 6 hours, while awake, with food</cpui-option>
          </cpui-combo-row>
          <cpui-combo-row title="Ward" value="1">
            <cpui-option value="1">Cardiology</cpui-option>
          </cpui-combo-row>
          <cpui-combo-row title="Disabled" disabled value="po">
            <cpui-option value="po">Oral</cpui-option>
            <cpui-option value="iv">Intravenous</cpui-option>
          </cpui-combo-row>
        </cpui-boxed-list>
      </div>`,
  }),
};

export const ComboRowOpen: Story = {
  render: () => ({
    template: `<div class="background" style="${page}; padding-block-end: 260px"><cpui-combo-row-shown /></div>`,
  }),
};

/** CpuiLinkRow: an action row that opens a link (a mail icon for mailto:). */
export const LinkRows: Story = {
  render: () => ({
    template: `
      <div class="background" style="${page}">
        <cpui-boxed-list>
          <cpui-link-row title="Dosing guideline" subtitle="Hospital formulary" uri="https://example.org/formulary/dosing" />
          <cpui-link-row title="Pharmacy" subtitle="pharmacy@example.org" uri="mailto:pharmacy@example.org" />
          <cpui-link-row title="Not available offline" uri="https://example.org/offline" disabled />
        </cpui-boxed-list>
      </div>`,
  }),
};

/** Section headers in plain lists (`listview > header`, `.rich-list > header`). */
export const SectionHeaders: Story = {
  render: () => ({
    props: { ward: 'w1' },
    template: `
      <div class="background" style="${page}">
        <cpui-list-box separators>
          <cpui-list-header headingLevel="3">Morning</cpui-list-header>
          <cpui-action-row title="Paracetamol" subtitle="1 g, 08:00" />
          <cpui-action-row title="Omeprazole" subtitle="20 mg, 08:00" />
          <cpui-list-header headingLevel="3">Evening</cpui-list-header>
          <cpui-action-row title="Enoxaparin" subtitle="40 mg, 20:00" />
        </cpui-list-box>
        <cpui-list-box richList selectionMode="single" [(value)]="ward" aria-label="Ward">
          <cpui-list-header>North wing</cpui-list-header>
          <cpui-list-box-row value="w1">Ward 1</cpui-list-box-row>
          <cpui-list-box-row value="w2">Ward 2</cpui-list-box-row>
          <cpui-list-header>South wing</cpui-list-header>
          <cpui-list-box-row value="w5">Ward 5</cpui-list-box-row>
        </cpui-list-box>
      </div>`,
  }),
};

function parseTime(text: string): number | null {
  const t = text.trim();
  if (!t) return null;
  const m = /^(\d{1,2})(?::(\d{2}))?$/.exec(t);
  if (!m) return NaN;
  const h = Number(m[1]), min = Number(m[2] ?? 0);
  return h < 24 && min < 60 ? h * 60 + min : NaN;
}
function formatTime(v: number): string {
  return `${String(Math.floor(v / 60)).padStart(2, '0')}:${String(v % 60).padStart(2, '0')}`;
}

/** `titleSelectable` (CpuiPreferencesRow:title-selectable) and a spin row with custom text (CpuiSpinRow input / output). */
export const SelectableTitlesAndCustomText: Story = {
  name: 'Selectable titles and custom text',
  render: () => ({
    props: { parseTime, formatTime, start: 480 },
    template: `
      <div class="background" style="${page}">
        <cpui-boxed-list>
          <cpui-action-row title="MRN 0042-7781-55" subtitle="Ward 4B, bed 12" titleSelectable subtitleSelectable />
          <cpui-expander-row title="Penicillin allergy" subtitle="Recorded 2026-03-02" titleSelectable>
            <cpui-action-row title="Reaction" subtitle="Rash" property />
          </cpui-expander-row>
          <cpui-spin-row title="First dose" subtitle="Time of day" [min]="0" [max]="1425" [step]="15" wrap
                        [parse]="parseTime" [format]="formatTime" [(value)]="start" />
        </cpui-boxed-list>
      </div>`,
  }),
};

/**
 * Rows as drop targets (decision 0040): `[cpuiDropTarget]` on any row takes content dragged with HTML drag and
 * drop (files, text) and marks the row with `data-cpui-drop-active`. Moving rows within a list is not upstream.
 */
export const DropOnRows: Story = {
  render: () => ({
    props: { last: 'Drag the note onto a row.' },
    template: `
      <div class="background" style="display: grid; gap: 18px; padding: 24px; max-inline-size: 480px">
        <span class="card" draggable="true" style="padding: 12px; justify-self: start"
              (dragstart)="$event.dataTransfer.setData('text/plain', 'Discharge note')">Discharge note</span>
        <cpui-boxed-list>
          <cpui-action-row title="Attach to visit" subtitle="Drop text here" [cpuiDropTarget]="['text/plain', 'Files']"
                          (dropped)="last = 'Attached to visit: ' + $event.dataTransfer.getData('text/plain')" />
          <cpui-action-row title="Attach to order" subtitle="Drop text here" [cpuiDropTarget]="['text/plain', 'Files']"
                          (dropped)="last = 'Attached to order: ' + $event.dataTransfer.getData('text/plain')" />
        </cpui-boxed-list>
        <cpui-boxed-list separate>
          <cpui-action-row title="Send to care team" [cpuiDropTarget]="['text/plain']"
                          (dropped)="last = 'Sent: ' + $event.dataTransfer.getData('text/plain')" />
          <cpui-action-row title="Not a drop target" />
        </cpui-boxed-list>
        <span class="dimmed" role="status">{{ last }}</span>
      </div>`,
  }),
  play: async ({ canvasElement }) => {
    const row = canvasElement.querySelectorAll<HTMLElement>('cpui-action-row')[2]!;
    const dataTransfer = new DataTransfer();
    dataTransfer.setData('text/plain', 'Discharge note');
    row.dispatchEvent(new DragEvent('dragenter', { bubbles: true, cancelable: true, dataTransfer }));
    row.dispatchEvent(new DragEvent('dragover', { bubbles: true, cancelable: true, dataTransfer }));
    await waitFor(() => expect(row.hasAttribute('data-cpui-drop-active')).toBe(true));
    row.dispatchEvent(new DragEvent('drop', { bubbles: true, cancelable: true, dataTransfer }));
    await waitFor(() => expect(canvasElement.querySelector('[role="status"]')!.textContent).toContain('Sent: Discharge note'));
    expect(row.hasAttribute('data-cpui-drop-active')).toBe(false);
  },
};
