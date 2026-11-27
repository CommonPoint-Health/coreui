// SPDX-License-Identifier: LGPL-3.0-or-later
import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { AdwButton } from 'adwaita-clinical/button';
import { AdwCheck } from 'adwaita-clinical/check';
import { AdwOption } from 'adwaita-clinical/dropdown';
import { AdwIcon } from 'adwaita-clinical/icon';
import {
  AdwActionRow,
  AdwActivatableWidget,
  AdwBoxedList,
  AdwButtonRow,
  AdwComboRow,
  AdwEntryRow,
  AdwExpanderRow,
  AdwLinkRow,
  AdwListBox,
  AdwListBoxRow,
  AdwListHeader,
  AdwPasswordEntryRow,
  AdwRowBody,
  AdwRowPrefix,
  AdwRowSuffix,
  AdwSpinRow,
  AdwSwitchRow,
} from 'adwaita-clinical/list';
import { AdwHeaderSuffix, AdwPreferencesGroup } from 'adwaita-clinical/preferences';
import { AdwSwitch } from 'adwaita-clinical/switch';

@Component({
  selector: 'demo-lists-page',
  imports: [
    AdwActionRow,
    AdwActivatableWidget,
    AdwBoxedList,
    AdwButton,
    AdwButtonRow,
    AdwCheck,
    AdwComboRow,
    AdwEntryRow,
    AdwExpanderRow,
    AdwHeaderSuffix,
    AdwIcon,
    AdwLinkRow,
    AdwListBox,
    AdwListBoxRow,
    AdwListHeader,
    AdwOption,
    AdwPasswordEntryRow,
    AdwPreferencesGroup,
    AdwRowPrefix,
    AdwRowBody,
    AdwRowSuffix,
    AdwSpinRow,
    AdwSwitch,
    AdwSwitchRow,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="demo-page">
      <adw-preferences-group title="Action rows" description="Activatable rows, rows holding controls, property rows">
        <button adw-button adwHeaderSuffix flat>Edit</button>
        <adw-action-row title="Lab results" subtitle="3 new since yesterday" iconName="results-multiple-symbolic" activatable>
          <adw-icon adwRowSuffix name="go-next-symbolic" />
        </adw-action-row>
        <adw-action-row title="Notify on critical results" subtitle="Clicking the row toggles the switch">
          <button adw-switch adwRowSuffix adwActivatableWidget [(active)]="notify"></button>
        </adw-action-row>
        <adw-action-row title="Include inactive orders">
          <input type="checkbox" adw-check adwRowPrefix adwActivatableWidget />
        </adw-action-row>
        <adw-action-row title="Medical record number" subtitle="0042-7781-55" property monospace subtitleSelectable />
        <adw-action-row title="Discharge summary" subtitle="Not available yet" activatable disabled />
        <adw-action-row title="Nursing note" subtitle="08:40, R. Mensah">
          <p adwRowBody class="body" style="margin: 0">Patient comfortable overnight. Pain 2/10. Mobilising with frame.</p>
        </adw-action-row>
        <adw-action-row title="A long title that wraps onto more lines when the window is narrow, and with OpenDyslexic"
                        subtitle="Rows grow with their text; nothing is clipped" />
      </adw-preferences-group>

      <adw-preferences-group title="Value rows" description="Each row is also a form control">
        <adw-switch-row title="Spell checking" subtitle="Underline unknown words" [(active)]="spell" />
        <adw-entry-row title="Preferred name" [(text)]="name" />
        <adw-entry-row title="Room" showApplyButton [(text)]="room" />
        <adw-password-entry-row title="PIN" />
        <adw-spin-row title="Dose" subtitle="mg" [min]="0" [max]="1000" [step]="50" [(value)]="dose" />
        <adw-combo-row title="Route" [(value)]="route">
          <adw-option value="po">Oral</adw-option>
          <adw-option value="iv">Intravenous</adw-option>
          <adw-option value="sc">Subcutaneous</adw-option>
        </adw-combo-row>
        <adw-combo-row title="Frequency" subtitle="With search" enableSearch [(value)]="frequency">
          @for (f of frequencies; track f) {
            <adw-option [value]="f">{{ f }}</adw-option>
          }
        </adw-combo-row>
        <adw-expander-row title="Vital signs" subtitle="Last taken 08:00" iconName="heart-symbolic" [(expanded)]="vitalsOpen">
          <adw-action-row title="Heart rate" subtitle="72 bpm" property />
          <adw-action-row title="Blood pressure" subtitle="118 / 76 mmHg" property />
          <adw-action-row title="SpO₂" subtitle="98 %" property />
        </adw-expander-row>
        <adw-link-row title="libadwaita documentation" uri="https://gnome.pages.gitlab.gnome.org/libadwaita/doc/main/" />
      </adw-preferences-group>

      <section class="demo-section" aria-labelledby="ls-buttons">
        <h2 class="title-4" id="ls-buttons">Button rows</h2>
        <adw-boxed-list>
          <adw-button-row title="Add Allergy" startIconName="list-add-symbolic" />
        </adw-boxed-list>
        <adw-boxed-list>
          <adw-button-row title="Sign Order" variant="suggested" />
        </adw-boxed-list>
        <adw-boxed-list>
          <adw-button-row title="Discontinue Medication" variant="destructive" />
        </adw-boxed-list>
      </section>

      <section class="demo-section" aria-labelledby="ls-select">
        <h2 class="title-4" id="ls-select">Selection lists</h2>
        <div class="demo-columns">
          <div class="demo-field">
            <h3 class="heading" id="ls-single">Single</h3>
            <adw-boxed-list selectionMode="single" [(value)]="ward" aria-labelledby="ls-single">
              <adw-action-row value="a" title="Ward 4A" subtitle="Cardiology" />
              <adw-action-row value="b" title="Ward 4B" subtitle="Cardiology" />
              <adw-action-row value="c" title="Ward 2A" subtitle="Closed" disabled />
              <adw-action-row value="d" title="Ward 2B" subtitle="Oncology" />
            </adw-boxed-list>
          </div>
          <div class="demo-field">
            <h3 class="heading" id="ls-multi">Multiple (Ctrl / Shift, Space toggles)</h3>
            <adw-boxed-list selectionMode="multiple" separate [(value)]="wards" aria-labelledby="ls-multi">
              <adw-action-row value="a" title="Ward 4A" />
              <adw-action-row value="b" title="Ward 4B" />
              <adw-action-row value="c" title="Ward 2A" />
            </adw-boxed-list>
          </div>
        </div>
      </section>

      <section class="demo-section" aria-labelledby="ls-plain">
        <h2 class="title-4" id="ls-plain">Plain list box</h2>
        <adw-list-box richList selectionMode="browse" [(value)]="unit" aria-labelledby="ls-plain" class="card">
          <adw-list-header>Inpatient</adw-list-header>
          <adw-list-box-row value="icu">Intensive care</adw-list-box-row>
          <adw-list-box-row value="ped">Paediatrics</adw-list-box-row>
          <adw-list-header>Outpatient</adw-list-header>
          <adw-list-box-row value="ed">Emergency department</adw-list-box-row>
          <adw-list-box-row value="clinic">Day clinic</adw-list-box-row>
        </adw-list-box>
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
