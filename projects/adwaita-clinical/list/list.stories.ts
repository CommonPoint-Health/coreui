// SPDX-License-Identifier: LGPL-3.0-or-later
import { ChangeDetectionStrategy, Component, afterNextRender, viewChild } from '@angular/core';
import type { Meta, StoryObj } from '@storybook/angular-vite';
import { moduleMetadata } from '@storybook/angular-vite';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { AdwButton } from 'adwaita-clinical/button';
import { AdwCheck } from 'adwaita-clinical/check';
import { AdwIcon } from 'adwaita-clinical/icon';
import { AdwDropTarget } from 'adwaita-clinical';
import { expect, waitFor } from 'storybook/test';
import { AdwSwitch } from 'adwaita-clinical/switch';
import { AdwActionRow, AdwRowBody, AdwRowPrefix, AdwRowSuffix } from './action-row';
import { AdwBoxedList, AdwListBox } from './list';
import { AdwActivatableWidget } from './list-base';
import { AdwListBoxRow } from './row';
import { AdwOption } from 'adwaita-clinical/dropdown';
import { AdwButtonRow } from './button-row';
import { AdwComboRow } from './combo-row';
import { AdwEntryRow, AdwPasswordEntryRow } from './entry-row';
import { AdwExpanderRow } from './expander-row';
import { AdwSpinRow } from './spin-row';
import { AdwSwitchRow } from './switch-row';
import { AdwLinkRow } from './link-row';
import { AdwListHeader } from './list-header';

/** A combo row with its list open on render, for screenshots. */
@Component({
  selector: 'adw-combo-row-shown',
  imports: [AdwBoxedList, AdwComboRow, AdwOption],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <adw-boxed-list>
      <adw-combo-row title="Route" value="iv" searchEnabled>
        <adw-option value="po">Oral</adw-option>
        <adw-option value="iv">Intravenous</adw-option>
        <adw-option value="sc">Subcutaneous</adw-option>
      </adw-combo-row>
    </adw-boxed-list>
  `,
})
class ComboRowShown {
  private readonly row = viewChild.required(AdwComboRow);
  constructor() {
    afterNextRender(() => this.row().activate());
  }
}

const page = 'padding: 16px; display: grid; gap: 24px; max-inline-size: 36em';
const label = 'class="heading" style="margin: 0 0 6px"';

const meta: Meta<AdwBoxedList> = {
  title: 'Lists/Boxed list',
  component: AdwBoxedList,
  tags: ['autodocs'],
  decorators: [
    moduleMetadata({
      imports: [
        ReactiveFormsModule,
        AdwBoxedList,
        AdwListBox,
        AdwListBoxRow,
        AdwActionRow,
        AdwRowPrefix,
        AdwRowSuffix,
        AdwRowBody,
        AdwActivatableWidget,
        AdwSwitch,
        AdwCheck,
        AdwButton,
        AdwIcon,
        AdwButtonRow,
        AdwComboRow,
        AdwOption,
        ComboRowShown,
        AdwSwitchRow,
        AdwEntryRow,
        AdwPasswordEntryRow,
        AdwSpinRow,
        AdwExpanderRow,
        AdwLinkRow,
        AdwListHeader,
        AdwDropTarget,
      ],
    }),
  ],
  parameters: {
    docs: {
      description: {
        component:
          'Import from `adwaita-clinical/list`. `adw-boxed-list` (`.boxed-list`, `separate` → ' +
          '`.boxed-list-separate`) and `adw-list-box` (plain list: `separators`, `richList`) hold rows: ' +
          '`adw-action-row` (title, subtitle, icon, `adwRowPrefix` / `adwRowSuffix` / `adwRowBody` content) or ' +
          '`adw-list-box-row` (any content). `selectionMode="none"` (default) is a `list`; rows may hold ' +
          'controls; `activatable` rows get an activator (`activated`, or a link with `href`); ' +
          '`adwActivatableWidget` makes a click on the row click that control. Up / Down / Home / End move ' +
          'between activatable rows. `single` / `browse` / `multiple` make an APG listbox with `[(value)]` or ' +
          'Angular forms; options hold no controls; a click selects and activates (`activateOnSingleClick`, on; off, a double click activates). Specialised rows: `adw-button-row`, `adw-switch-row` ' +
          '(`[(active)]`), `adw-entry-row` / `adw-password-entry-row` (`[(text)]`, floating title, apply button), ' +
          '`adw-spin-row` (`[(value)]`) and `adw-expander-row` (`[(expanded)]`, nested rows); the value rows ' +
          'work with Angular forms. Entry, password entry, spin and combo rows take `readonly`: the value shows ' +
          'and can be focused, but not changed (a combo row\'s list stays closed). `adw-link-row` (`uri`, `[(visited)]`, `activateLink`) opens a link, in a new tab ' +
          'unless it is `mailto:`. `adw-list-header` (`headingLevel`) heads a section of an `adw-list-box`. Rows built on ' +
          'the action row take `titleSelectable` / `subtitleSelectable`; spin rows take `parse` / `format`. ' +
          'Harnesses: `adwaita-clinical/list/testing`.',
      },
    },
  },
};
export default meta;

type Story = StoryObj<AdwBoxedList>;

export const BoxedList: Story = {
  render: () => ({
    template: `
      <div class="background" style="${page}">
        <div>
          <h2 ${label}>Boxed list</h2>
          <adw-boxed-list>
            <adw-action-row title="Lab results" subtitle="3 new since yesterday" activatable>
              <adw-icon adwRowSuffix name="go-next-symbolic" />
            </adw-action-row>
            <adw-action-row title="Notify on critical results" subtitle="Also when the chart is closed">
              <button adw-switch adwRowSuffix adwActivatableWidget [active]="true"></button>
            </adw-action-row>
            <adw-action-row title="Include inactive orders">
              <input type="checkbox" adw-check adwRowPrefix adwActivatableWidget />
            </adw-action-row>
            <adw-action-row title="Care team" subtitle="4 members">
              <button adw-button flat adwRowSuffix>Edit</button>
            </adw-action-row>
            <adw-action-row title="Discharge summary" subtitle="Not available yet" activatable disabled />
          </adw-boxed-list>
        </div>
        <div>
          <h2 ${label}>Separate</h2>
          <adw-boxed-list separate>
            <adw-action-row title="Morning round" subtitle="Ward 4B" activatable />
            <adw-action-row title="Afternoon round" subtitle="Ward 2A" activatable />
          </adw-boxed-list>
        </div>
        <div class="osd" style="padding: 12px; border-radius: 12px">
          <adw-boxed-list>
            <adw-action-row title="On an OSD surface" activatable />
            <adw-action-row title="Second row" activatable />
          </adw-boxed-list>
        </div>
      </div>`,
  }),
};

export const ActionRows: Story = {
  render: () => ({
    template: `
      <div class="background" style="${page}">
        <adw-boxed-list>
          <adw-action-row title="Title only" />
          <adw-action-row title="Title and subtitle" subtitle="The subtitle is smaller and dimmed" />
          <adw-action-row title="With an icon" subtitle="iconName" iconName="heart-symbolic" />
          <adw-action-row title="Link row" subtitle='href="#"' href="#" activatable>
            <adw-icon adwRowSuffix name="go-next-symbolic" />
          </adw-action-row>
          <adw-action-row title="A long title that is cut off after one line because titleLines is set to one"
                          titleLines="1"
                          subtitle="A long subtitle that wraps onto several lines, as GTK wraps labels by word and character, until subtitleLines cuts it off after the second line"
                          subtitleLines="2" />
          <adw-action-row title="Medical record number" subtitle="0042-7781-55" property monospace subtitleSelectable />
          <adw-action-row title="Attending" subtitle="Dr. Imani Okafor" property />
          <adw-action-row title="With a body" subtitle="Content below the title">
            <p adwRowBody class="body" style="margin: 0">
              The body spans the row under the header (AdwActionRow:body).
            </p>
          </adw-action-row>
        </adw-boxed-list>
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
          <adw-boxed-list selectionMode="single" [(value)]="ward" aria-labelledby="sel-single">
            <adw-action-row value="a" title="Ward 4A" subtitle="Cardiology" />
            <adw-action-row value="b" title="Ward 4B" subtitle="Cardiology" />
            <adw-action-row value="c" title="Ward 2A" subtitle="Closed" disabled />
            <adw-action-row value="d" title="Ward 2B" subtitle="Oncology" />
          </adw-boxed-list>
        </div>
        <div>
          <h2 ${label} id="sel-multi">Multiple (Ctrl / Shift, Space toggles)</h2>
          <adw-boxed-list selectionMode="multiple" separate [(value)]="wards" aria-labelledby="sel-multi">
            <adw-action-row value="a" title="Ward 4A" />
            <adw-action-row value="b" title="Ward 4B" />
            <adw-action-row value="c" title="Ward 2A" />
          </adw-boxed-list>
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
          <adw-list-box separators>
            <adw-action-row title="Heart rate" subtitle="72 bpm" property />
            <adw-action-row title="Blood pressure" subtitle="118 / 76 mmHg" property />
            <adw-action-row title="SpO₂" subtitle="98 %" property />
          </adw-list-box>
        </div>
        <div>
          <h2 ${label} id="plain-unit">Rich list, single selection</h2>
          <adw-list-box richList selectionMode="browse" [(value)]="unit" aria-labelledby="plain-unit">
            <adw-list-box-row value="icu">Intensive care</adw-list-box-row>
            <adw-list-box-row value="ed">Emergency department</adw-list-box-row>
            <adw-list-box-row value="ped">Paediatrics</adw-list-box-row>
          </adw-list-box>
        </div>
      </div>`,
  }),
};

export const ButtonRows: Story = {
  render: () => ({
    template: `
      <div class="background" style="${page}">
        <adw-boxed-list>
          <adw-button-row title="Add Allergy" startIconName="list-add-symbolic" />
        </adw-boxed-list>
        <adw-boxed-list>
          <adw-button-row title="Sign Order" variant="suggested" />
        </adw-boxed-list>
        <adw-boxed-list>
          <adw-button-row title="Discontinue Medication" variant="destructive" endIconName="go-next-symbolic" />
        </adw-boxed-list>
        <adw-boxed-list>
          <adw-action-row title="Order set" subtitle="Sepsis bundle" />
          <adw-button-row title="Add Order" startIconName="list-add-symbolic" />
          <adw-button-row title="Not available" disabled />
        </adw-boxed-list>
      </div>`,
  }),
};

export const ValueRows: Story = {
  render: () => ({
    props: { notify: true, name: '', room: '4B', dose: 250 },
    template: `
      <div class="background" style="${page}">
        <adw-boxed-list>
          <adw-switch-row title="Notify on critical results" subtitle="Also when the chart is closed" [(active)]="notify" />
          <adw-switch-row title="Disabled switch row" disabled />
        </adw-boxed-list>
        <adw-boxed-list>
          <adw-entry-row title="Preferred name" [(text)]="name" autocomplete="nickname" />
          <adw-entry-row title="Room" showApplyButton [(text)]="room" />
          <adw-entry-row title="Medical record number" text="0042-7781-55" monospace [editable]="false" />
          <adw-password-entry-row title="Password" autocomplete="current-password" />
          <adw-entry-row title="Disabled" text="Locked" disabled />
        </adw-boxed-list>
        <adw-boxed-list>
          <adw-spin-row title="Dose" subtitle="mg" [min]="0" [max]="1000" [step]="50" [(value)]="dose" />
          <adw-spin-row title="Disabled" [value]="3" disabled />
        </adw-boxed-list>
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
        <adw-boxed-list>
          <adw-switch-row title="Consent recorded" [formControl]="consent" />
          <adw-entry-row title="Preferred name" [formControl]="name" />
          <adw-password-entry-row title="Password" [formControl]="password" />
          <adw-spin-row title="Dose" subtitle="mg, at most 1000" [min]="0" [max]="2000" [step]="50" [formControl]="dose" />
          <adw-combo-row title="Route" [formControl]="route">
            <adw-option value="po">Oral</adw-option>
            <adw-option value="iv">Intravenous</adw-option>
          </adw-combo-row>
        </adw-boxed-list>
      </div>`,
  }),
};

/** Read-only rows: the value shows and can be focused and copied, but not changed. */
export const ReadonlyRows: Story = {
  render: () => ({
    props: { room: '4B', password: 'hunter2', dose: 250, route: 'iv' },
    template: `
      <div class="background" style="${page}">
        <adw-boxed-list>
          <adw-entry-row title="Room" readonly [(text)]="room" />
          <adw-password-entry-row title="Password" readonly [(text)]="password" />
          <adw-spin-row title="Dose" subtitle="mg" [min]="0" [max]="1000" [step]="50" readonly [(value)]="dose" />
          <adw-combo-row title="Route" readonly [(value)]="route">
            <adw-option value="po">Oral</adw-option>
            <adw-option value="iv">Intravenous</adw-option>
          </adw-combo-row>
        </adw-boxed-list>
      </div>`,
  }),
};

export const ExpanderRows: Story = {
  render: () => ({
    template: `
      <div class="background" style="${page}">
        <adw-boxed-list>
          <adw-expander-row title="Vital signs" subtitle="Last taken 08:00" [expanded]="true" iconName="heart-symbolic">
            <adw-action-row title="Heart rate" subtitle="72 bpm" property />
            <adw-action-row title="Temperature" subtitle="36.8 °C" property />
          </adw-expander-row>
          <adw-expander-row title="Collapsed" subtitle="Two nested rows">
            <adw-action-row title="Hidden one" />
            <adw-action-row title="Hidden two" />
          </adw-expander-row>
          <adw-expander-row title="Reminders" showEnableSwitch [expanded]="true">
            <adw-switch-row title="Daily summary" />
          </adw-expander-row>
        </adw-boxed-list>
        <adw-boxed-list separate>
          <adw-expander-row title="Separate, expanded" [expanded]="true">
            <adw-action-row title="Nested" />
          </adw-expander-row>
          <adw-expander-row title="Separate, collapsed">
            <adw-action-row title="Nested" />
          </adw-expander-row>
        </adw-boxed-list>
      </div>`,
  }),
};

export const ComboRows: Story = {
  render: () => ({
    template: `
      <div class="background" style="${page}; padding-block-end: 220px">
        <adw-boxed-list>
          <adw-combo-row title="Route" value="iv">
            <adw-option value="po">Oral</adw-option>
            <adw-option value="iv">Intravenous</adw-option>
            <adw-option value="sc">Subcutaneous</adw-option>
          </adw-combo-row>
          <adw-combo-row title="Unit" useSubtitle value="ml">
            <adw-option value="mg">mg</adw-option>
            <adw-option value="ml">mL</adw-option>
          </adw-combo-row>
          <adw-combo-row title="Frequency" subtitle="How often" value="q6h" iconName="alarm-clock-symbolic">
            <adw-option value="q4h">Every 4 hours</adw-option>
            <adw-option value="q6h">Every 6 hours, while awake, with food</adw-option>
          </adw-combo-row>
          <adw-combo-row title="Ward" value="1">
            <adw-option value="1">Cardiology</adw-option>
          </adw-combo-row>
          <adw-combo-row title="Disabled" disabled value="po">
            <adw-option value="po">Oral</adw-option>
            <adw-option value="iv">Intravenous</adw-option>
          </adw-combo-row>
        </adw-boxed-list>
      </div>`,
  }),
};

export const ComboRowOpen: Story = {
  render: () => ({
    template: `<div class="background" style="${page}; padding-block-end: 260px"><adw-combo-row-shown /></div>`,
  }),
};

/** AdwLinkRow: an action row that opens a link (a mail icon for mailto:). */
export const LinkRows: Story = {
  render: () => ({
    template: `
      <div class="background" style="${page}">
        <adw-boxed-list>
          <adw-link-row title="Dosing guideline" subtitle="Hospital formulary" uri="https://example.org/formulary/dosing" />
          <adw-link-row title="Pharmacy" subtitle="pharmacy@example.org" uri="mailto:pharmacy@example.org" />
          <adw-link-row title="Not available offline" uri="https://example.org/offline" disabled />
        </adw-boxed-list>
      </div>`,
  }),
};

/** Section headers in plain lists (`listview > header`, `.rich-list > header`). */
export const SectionHeaders: Story = {
  render: () => ({
    props: { ward: 'w1' },
    template: `
      <div class="background" style="${page}">
        <adw-list-box separators>
          <adw-list-header headingLevel="3">Morning</adw-list-header>
          <adw-action-row title="Paracetamol" subtitle="1 g, 08:00" />
          <adw-action-row title="Omeprazole" subtitle="20 mg, 08:00" />
          <adw-list-header headingLevel="3">Evening</adw-list-header>
          <adw-action-row title="Enoxaparin" subtitle="40 mg, 20:00" />
        </adw-list-box>
        <adw-list-box richList selectionMode="single" [(value)]="ward" aria-label="Ward">
          <adw-list-header>North wing</adw-list-header>
          <adw-list-box-row value="w1">Ward 1</adw-list-box-row>
          <adw-list-box-row value="w2">Ward 2</adw-list-box-row>
          <adw-list-header>South wing</adw-list-header>
          <adw-list-box-row value="w5">Ward 5</adw-list-box-row>
        </adw-list-box>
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

/** `titleSelectable` (AdwPreferencesRow:title-selectable) and a spin row with custom text (AdwSpinRow input / output). */
export const SelectableTitlesAndCustomText: Story = {
  name: 'Selectable titles and custom text',
  render: () => ({
    props: { parseTime, formatTime, start: 480 },
    template: `
      <div class="background" style="${page}">
        <adw-boxed-list>
          <adw-action-row title="MRN 0042-7781-55" subtitle="Ward 4B, bed 12" titleSelectable subtitleSelectable />
          <adw-expander-row title="Penicillin allergy" subtitle="Recorded 2026-03-02" titleSelectable>
            <adw-action-row title="Reaction" subtitle="Rash" property />
          </adw-expander-row>
          <adw-spin-row title="First dose" subtitle="Time of day" [min]="0" [max]="1425" [step]="15" wrap
                        [parse]="parseTime" [format]="formatTime" [(value)]="start" />
        </adw-boxed-list>
      </div>`,
  }),
};

/**
 * Rows as drop targets (decision 0040): `[adwDropTarget]` on any row takes content dragged with HTML drag and
 * drop (files, text) and marks the row with `data-ac-drop-active`. Moving rows within a list is not upstream.
 */
export const DropOnRows: Story = {
  render: () => ({
    props: { last: 'Drag the note onto a row.' },
    template: `
      <div class="background" style="display: grid; gap: 18px; padding: 24px; max-inline-size: 480px">
        <span class="card" draggable="true" style="padding: 12px; justify-self: start"
              (dragstart)="$event.dataTransfer.setData('text/plain', 'Discharge note')">Discharge note</span>
        <adw-boxed-list>
          <adw-action-row title="Attach to visit" subtitle="Drop text here" [adwDropTarget]="['text/plain', 'Files']"
                          (dropped)="last = 'Attached to visit: ' + $event.dataTransfer.getData('text/plain')" />
          <adw-action-row title="Attach to order" subtitle="Drop text here" [adwDropTarget]="['text/plain', 'Files']"
                          (dropped)="last = 'Attached to order: ' + $event.dataTransfer.getData('text/plain')" />
        </adw-boxed-list>
        <adw-boxed-list separate>
          <adw-action-row title="Send to care team" [adwDropTarget]="['text/plain']"
                          (dropped)="last = 'Sent: ' + $event.dataTransfer.getData('text/plain')" />
          <adw-action-row title="Not a drop target" />
        </adw-boxed-list>
        <span class="dimmed" role="status">{{ last }}</span>
      </div>`,
  }),
  play: async ({ canvasElement }) => {
    const row = canvasElement.querySelectorAll<HTMLElement>('adw-action-row')[2]!;
    const dataTransfer = new DataTransfer();
    dataTransfer.setData('text/plain', 'Discharge note');
    row.dispatchEvent(new DragEvent('dragenter', { bubbles: true, cancelable: true, dataTransfer }));
    row.dispatchEvent(new DragEvent('dragover', { bubbles: true, cancelable: true, dataTransfer }));
    await waitFor(() => expect(row.hasAttribute('data-ac-drop-active')).toBe(true));
    row.dispatchEvent(new DragEvent('drop', { bubbles: true, cancelable: true, dataTransfer }));
    await waitFor(() => expect(canvasElement.querySelector('[role="status"]')!.textContent).toContain('Sent: Discharge note'));
    expect(row.hasAttribute('data-ac-drop-active')).toBe(false);
  },
};
