// SPDX-License-Identifier: LGPL-3.0-or-later
import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { CpuiButton } from 'commonpoint-health-coreui/button';
import { CpuiCheck } from 'commonpoint-health-coreui/check';
import { CpuiOption } from 'commonpoint-health-coreui/dropdown';
import { CpuiIcon } from 'commonpoint-health-coreui/icon';
import {
  CpuiActionRow,
  CpuiActivatableWidget,
  CpuiBoxedList,
  CpuiButtonRow,
  CpuiComboRow,
  CpuiEntryRow,
  CpuiExpanderRow,
  CpuiLinkRow,
  CpuiListBox,
  CpuiListBoxRow,
  CpuiListHeader,
  CpuiPasswordEntryRow,
  CpuiRowBody,
  CpuiRowPrefix,
  CpuiRowSuffix,
  CpuiSpinRow,
  CpuiSwitchRow,
} from 'commonpoint-health-coreui/list';
import { CpuiHeaderSuffix, CpuiPreferencesGroup } from 'commonpoint-health-coreui/preferences';
import { CpuiSwitch } from 'commonpoint-health-coreui/switch';

@Component({
  selector: 'demo-lists-page',
  imports: [
    CpuiActionRow,
    CpuiActivatableWidget,
    CpuiBoxedList,
    CpuiButton,
    CpuiButtonRow,
    CpuiCheck,
    CpuiComboRow,
    CpuiEntryRow,
    CpuiExpanderRow,
    CpuiHeaderSuffix,
    CpuiIcon,
    CpuiLinkRow,
    CpuiListBox,
    CpuiListBoxRow,
    CpuiListHeader,
    CpuiOption,
    CpuiPasswordEntryRow,
    CpuiPreferencesGroup,
    CpuiRowPrefix,
    CpuiRowBody,
    CpuiRowSuffix,
    CpuiSpinRow,
    CpuiSwitch,
    CpuiSwitchRow,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="demo-page">
      <cpui-preferences-group title="Action rows" description="Activatable rows, rows holding controls, property rows">
        <button cpui-button cpuiHeaderSuffix flat>Edit</button>
        <cpui-action-row title="Lab results" subtitle="3 new since yesterday" iconName="beaker-symbolic" activatable>
          <cpui-icon cpuiRowSuffix name="go-next-symbolic" />
        </cpui-action-row>
        <cpui-action-row title="Notify on critical results" subtitle="Clicking the row toggles the switch">
          <button cpui-switch cpuiRowSuffix cpuiActivatableWidget [(active)]="notify"></button>
        </cpui-action-row>
        <cpui-action-row title="Include inactive orders">
          <input type="checkbox" cpui-check cpuiRowPrefix cpuiActivatableWidget />
        </cpui-action-row>
        <cpui-action-row title="Medical record number" subtitle="0042-7781-55" property monospace subtitleSelectable />
        <cpui-action-row title="Discharge summary" subtitle="Not available yet" activatable disabled />
        <cpui-action-row title="Nursing note" subtitle="08:40, R. Mensah">
          <p cpuiRowBody class="body" style="margin: 0">Patient comfortable overnight. Pain 2/10. Mobilising with frame.</p>
        </cpui-action-row>
        <cpui-action-row title="A long title that wraps onto more lines when the window is narrow, and with OpenDyslexic"
                        subtitle="Rows grow with their text; nothing is clipped" />
      </cpui-preferences-group>

      <cpui-preferences-group title="Value rows" description="Each row is also a form control">
        <cpui-switch-row title="Spell checking" subtitle="Underline unknown words" [(active)]="spell" />
        <cpui-entry-row title="Preferred name" [(text)]="name" />
        <cpui-entry-row title="Room" showApplyButton [(text)]="room" />
        <cpui-password-entry-row title="PIN" />
        <cpui-spin-row title="Dose" subtitle="mg" [min]="0" [max]="1000" [step]="50" [(value)]="dose" />
        <cpui-combo-row title="Route" [(value)]="route">
          <cpui-option value="po">Oral</cpui-option>
          <cpui-option value="iv">Intravenous</cpui-option>
          <cpui-option value="sc">Subcutaneous</cpui-option>
        </cpui-combo-row>
        <cpui-combo-row title="Frequency" subtitle="With search" searchEnabled [(value)]="frequency">
          @for (f of frequencies; track f) {
            <cpui-option [value]="f">{{ f }}</cpui-option>
          }
        </cpui-combo-row>
        <cpui-expander-row title="Vital signs" subtitle="Last taken 08:00" iconName="heart-symbolic" [(expanded)]="vitalsOpen">
          <cpui-action-row title="Heart rate" subtitle="72 bpm" property />
          <cpui-action-row title="Blood pressure" subtitle="118 / 76 mmHg" property />
          <cpui-action-row title="SpO₂" subtitle="98 %" property />
        </cpui-expander-row>
        <cpui-link-row title="libadwaita documentation" uri="https://gnome.pages.gitlab.gnome.org/libadwaita/doc/main/" />
      </cpui-preferences-group>

      <section class="demo-section" aria-labelledby="ls-buttons">
        <h2 class="title-4" id="ls-buttons">Button rows</h2>
        <cpui-boxed-list>
          <cpui-button-row title="Add Allergy" startIconName="list-add-symbolic" />
        </cpui-boxed-list>
        <cpui-boxed-list>
          <cpui-button-row title="Sign Order" variant="suggested" />
        </cpui-boxed-list>
        <cpui-boxed-list>
          <cpui-button-row title="Discontinue Medication" variant="destructive" />
        </cpui-boxed-list>
      </section>

      <section class="demo-section" aria-labelledby="ls-select">
        <h2 class="title-4" id="ls-select">Selection lists</h2>
        <div class="demo-columns">
          <div class="demo-field">
            <h3 class="heading" id="ls-single">Single</h3>
            <cpui-boxed-list selectionMode="single" [(value)]="ward" aria-labelledby="ls-single">
              <cpui-action-row value="a" title="Ward 4A" subtitle="Cardiology" />
              <cpui-action-row value="b" title="Ward 4B" subtitle="Cardiology" />
              <cpui-action-row value="c" title="Ward 2A" subtitle="Closed" disabled />
              <cpui-action-row value="d" title="Ward 2B" subtitle="Oncology" />
            </cpui-boxed-list>
          </div>
          <div class="demo-field">
            <h3 class="heading" id="ls-multi">Multiple (Ctrl / Shift, Space toggles)</h3>
            <cpui-boxed-list selectionMode="multiple" separate [(value)]="wards" aria-labelledby="ls-multi">
              <cpui-action-row value="a" title="Ward 4A" />
              <cpui-action-row value="b" title="Ward 4B" />
              <cpui-action-row value="c" title="Ward 2A" />
            </cpui-boxed-list>
          </div>
        </div>
      </section>

      <section class="demo-section" aria-labelledby="ls-plain">
        <h2 class="title-4" id="ls-plain">Plain list box</h2>
        <cpui-list-box richList selectionMode="browse" [(value)]="unit" aria-labelledby="ls-plain" class="card">
          <cpui-list-header>Inpatient</cpui-list-header>
          <cpui-list-box-row value="icu">Intensive care</cpui-list-box-row>
          <cpui-list-box-row value="ped">Paediatrics</cpui-list-box-row>
          <cpui-list-header>Outpatient</cpui-list-header>
          <cpui-list-box-row value="ed">Emergency department</cpui-list-box-row>
          <cpui-list-box-row value="clinic">Day clinic</cpui-list-box-row>
        </cpui-list-box>
        <p class="dimmed">Unit: {{ unit() }}</p>
      </section>
    </div>
  `,
})
export class ListsPage {
  protected readonly notify = signal(true);
  protected readonly spell = signal(true);
  protected readonly name = signal('Ada');
  protected readonly room = signal('4B-12');
  protected readonly dose = signal<number | null>(250);
  protected readonly route = signal<string | null>('iv');
  protected readonly frequency = signal<string | null>('Twice daily');
  protected readonly vitalsOpen = signal(true);
  protected readonly ward = signal<string | null>('b');
  protected readonly wards = signal<string[]>(['a']);
  protected readonly unit = signal<string | null>('icu');
  protected readonly frequencies = [
    'Once daily', 'Twice daily', 'Three times daily', 'Four times daily', 'Every 4 hours', 'Every 6 hours',
    'Every 8 hours', 'At night', 'As needed', 'Once only',
  ];
}
