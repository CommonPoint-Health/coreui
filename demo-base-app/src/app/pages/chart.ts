// SPDX-License-Identifier: LGPL-3.0-or-later
//
// Scenario: a ward list → patient chart workflow, the kind of screen Phase 2
// will build, laid out after an EHR mockup but made only from Phase 1 widgets.
//
// - Ward list: search, a notifications popover, rows that drill into a chart
//   (navigation view).
// - Chart: patient header with alert chips (buttons opening a popover), an
//   encounter dropdown, the contact-precautions banner, and a view stack
//   (Summary, Results, Medications, Orders, Flowsheet; Documents is hidden
//   from the switchers and opened from the More menu). The switcher sits in
//   the header bar and moves to a bottom bar when the pane is under 550sp (a
//   breakpoint bin: it follows the pane, not the window).
// - Summary: overview, vital sign tiles, recent results, problems,
//   medications, allergies and care team; "View All" switches the stack.
// - Flowsheet: a column view whose time columns follow a 12/24/48/72 h toggle
//   group and a date chosen in a calendar popover; out-of-range cells flagged.
// - Orders: signed through an alert dialog, confirmed by a toast with Undo.
//
// Not taken from the mockup: vital sign sparklines (charts come later, not in
// Phase 1 or 2). Status badges are styled spans: there is no badge widget.
import { CdkTableModule } from '@angular/cdk/table';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { AdwBreakpoint } from 'adwaita-clinical';
import { AdwAvatar } from 'adwaita-clinical/avatar';
import { AdwBanner } from 'adwaita-clinical/banner';
import { AdwButton, AdwButtonContent } from 'adwaita-clinical/button';
import { AdwCalendar } from 'adwaita-clinical/calendar';
import { AdwColumnView } from 'adwaita-clinical/column-view';
import { AdwAlertDialogService } from 'adwaita-clinical/dialog';
import { AdwDropdown, AdwOption } from 'adwaita-clinical/dropdown';
import { AdwEntry, AdwSearchEntry } from 'adwaita-clinical/entry';
import { AdwHeaderBar, AdwHeaderBarEnd, AdwHeaderBarTitle, AdwWindowTitle } from 'adwaita-clinical/header-bar';
import { AdwIcon, type IconName } from 'adwaita-clinical/icon';
import { AdwBreakpointBin } from 'adwaita-clinical/layout';
import { AdwLevelBar } from 'adwaita-clinical/level-bar';
import { AdwActionRow, AdwBoxedList, AdwRowBody, AdwRowPrefix, AdwRowSuffix } from 'adwaita-clinical/list';
import { AdwMenuButton, AdwMenuItem, AdwPopoverMenu } from 'adwaita-clinical/menu';
import { AdwNavigationPage, AdwNavigationView } from 'adwaita-clinical/navigation';
import { AdwPopover, AdwPopoverTrigger } from 'adwaita-clinical/popover';
import { AdwHeaderSuffix, AdwPreferencesGroup } from 'adwaita-clinical/preferences';
import { AdwStatusPage } from 'adwaita-clinical/status-page';
import { AdwToastService } from 'adwaita-clinical/toast';
import { AdwToggle, AdwToggleGroup } from 'adwaita-clinical/toggle-group';
import { AdwBottomBar, AdwToolbarView, AdwTopBar } from 'adwaita-clinical/toolbar-view';
import { AdwTooltip } from 'adwaita-clinical/tooltip';
import { AdwViewStack, AdwViewStackPage, AdwViewSwitcher, AdwViewSwitcherBar } from 'adwaita-clinical/view-stack';
import { EventLog } from '../shared/event-log';

/** A library style class that recolours `--accent-color`; '' keeps the text colour. */
type Tone = 'error' | 'warning' | 'success' | 'accent' | '';

interface PatientAlert {
  label: string;
  detail: string;
  tone: Tone;
  icon: IconName;
}

interface Patient {
  id: string;
  name: string;
  mrn: string;
  dob: Date;
  sex: string;
  bed: string;
  news: number;
  alerts: PatientAlert[];
}

interface Result {
  test: string;
  value: string;
  range: string;
  flag: '' | 'H' | 'L';
  time: string;
}

interface Order {
  id: number;
  name: string;
  detail: string;
  signed: boolean;
}

interface FlowRow {
  parameter: string;
  /** Normal range: numeric readings outside it are flagged. */
  low: number;
  high: number;
  /** Decimal places shown. */
  digits: number;
  /** One reading every 4 hours, oldest first; null = not taken yet. */
  readings: (number | string | null)[];
}

const ALLERGY: PatientAlert = {
  label: 'Allergy: Penicillin',
  detail: 'Anaphylaxis. Reaction: rash, shortness of breath (2019).',
  tone: 'error',
  icon: 'dialog-warning-symbolic',
};
const FALL_RISK: PatientAlert = {
  label: 'Fall Risk',
  detail: 'Morse fall scale 55. Bed alarm on, call bell in reach.',
  tone: 'warning',
  icon: 'dialog-warning-symbolic',
};
const CONTACT: PatientAlert = {
  label: 'Contact Precautions',
  detail: 'Isolation for MRSA. Gown and gloves on entry.',
  tone: 'accent',
  icon: 'info-outline-symbolic',
};

const PATIENTS: Patient[] = [
  { id: 'jane', name: 'Doe, Jane A.', mrn: '12345678', dob: new Date(1972, 2, 14), sex: 'Female', bed: '4B-10', news: 3, alerts: [ALLERGY, FALL_RISK, CONTACT] },
  { id: 'ada', name: 'Lovelace, Ada', mrn: '0042-7781-55', dob: new Date(1990, 11, 10), sex: 'Female', bed: '4B-12', news: 2, alerts: [ALLERGY] },
  { id: 'ben', name: 'Franklin, Ben', mrn: '0042-7781-56', dob: new Date(1941, 0, 17), sex: 'Male', bed: '4B-14', news: 6, alerts: [FALL_RISK] },
  { id: 'carmen', name: 'Ruiz, Carmen', mrn: '0042-7781-57', dob: new Date(1973, 6, 2), sex: 'Female', bed: '4B-15', news: 1, alerts: [] },
  { id: 'dmitri', name: 'Volkov, Dmitri', mrn: '0042-7781-58', dob: new Date(1958, 3, 21), sex: 'Male', bed: '4B-18', news: 4, alerts: [CONTACT] },
];

const RESULTS: Result[] = [
  { test: 'WBC', value: '12.4 K/µL', range: '4.0–11.0', flag: 'H', time: '04/07 14:20' },
  { test: 'Haemoglobin', value: '11.8 g/dL', range: '12.0–15.5', flag: 'L', time: '04/07 14:20' },
  { test: 'Sodium', value: '138 mmol/L', range: '135–145', flag: '', time: '04/07 14:20' },
  { test: 'Potassium', value: '4.1 mmol/L', range: '3.5–5.3', flag: '', time: '04/07 14:20' },
  { test: 'Creatinine', value: '1.0 mg/dL', range: '0.6–1.1', flag: '', time: '04/07 14:20' },
  { test: 'C-reactive protein', value: '64 mg/L', range: '< 5', flag: 'H', time: '04/07 06:10' },
];

const VITALS: { label: string; value: string; unit: string; icon: IconName }[] = [
  { label: 'Heart rate', value: '72', unit: 'bpm', icon: 'heart-symbolic' },
  { label: 'Blood pressure', value: '118/76', unit: 'mmHg', icon: 'cardiology-symbolic' },
  { label: 'Temperature', value: '36.8', unit: '°C', icon: 'medical-bag-symbolic' },
  { label: 'SpO₂', value: '98', unit: '%', icon: 'pulmonology-symbolic' },
];

const PROBLEMS: { name: string; status: string; tone: Tone; onset: string }[] = [
  { name: 'Pneumonia', status: 'Active', tone: 'accent', onset: '04/07/2025' },
  { name: 'Hypertension', status: 'Chronic', tone: '', onset: '2018' },
  { name: 'Type 2 diabetes mellitus', status: 'Chronic', tone: '', onset: '2016' },
];

const MEDICATIONS = [
  { name: 'Amoxicillin 500 mg PO TID', status: 'Active', start: '04/07/25' },
  { name: 'Lisinopril 10 mg PO daily', status: 'Active', start: '03/01/25' },
  { name: 'Metformin 500 mg PO BID', status: 'Active', start: '01/10/25' },
  { name: 'Paracetamol 1 g PO PRN', status: 'On hold', start: '04/07/25' },
];

const ALLERGIES: { substance: string; severity: string; tone: Tone; reaction: string }[] = [
  { substance: 'Penicillin', severity: 'Anaphylaxis', tone: 'error', reaction: 'Rash, shortness of breath' },
  { substance: 'Latex', severity: 'Moderate', tone: 'warning', reaction: 'Rash' },
];

const CARE_TEAM = [
  { role: 'Attending', name: 'Dr. Smith, Michael' },
  { role: 'Primary nurse', name: 'Taylor, Sarah, RN' },
  { role: 'Consults', name: 'Dr. Lee, David (Cardiology)' },
];

/** 20 four-hourly slots (72 h + the next two), oldest first; the last two are not taken yet. */
const FLOWSHEET: FlowRow[] = [
  { parameter: 'Temp (°C)', digits: 1, low: 36, high: 37.5, readings: [37.2, 37.9, 38.1, 37.6, 37.0, 36.9, 37.1, 36.8, 36.9, 37.0, 36.7, 36.9, 37.1, 36.9, 37.6, 36.8, 36.9, 36.8, null, null] },
  { parameter: 'HR (bpm)', digits: 0, low: 50, high: 100, readings: [104, 110, 98, 92, 88, 84, 80, 79, 81, 78, 77, 80, 78, 82, 101, 72, 74, 72, null, null] },
  { parameter: 'BP (mmHg)', digits: 0, low: 0, high: 0, readings: ['132/84', '128/80', '126/82', '124/80', '122/78', '120/78', '122/76', '121/77', '123/79', '122/78', '120/76', '121/78', '122/78', '124/80', '126/82', '118/76', '119/77', '118/76', null, null] },
  { parameter: 'SpO₂ (%)', digits: 0, low: 94, high: 100, readings: [92, 93, 94, 95, 96, 96, 97, 97, 96, 97, 98, 97, 97, 98, 93, 98, 98, 98, null, null] },
  { parameter: 'Glucose (mg/dL)', digits: 0, low: 70, high: 140, readings: [168, 152, 144, 138, 130, 126, 131, 129, 124, 133, 127, 125, 124, 132, 150, 128, 126, 124, null, null] },
];

const SECTION_TITLES: Record<string, string> = {
  summary: 'Summary',
  results: 'Results',
  medications: 'Medications',
  orders: 'Orders',
  flowsheet: 'Flowsheet',
  documents: 'Documents',
};

@Component({
  selector: 'demo-chart-page',
  imports: [
    AdwActionRow,
    AdwAvatar,
    AdwBanner,
    AdwBottomBar,
    AdwBoxedList,
    AdwBreakpoint,
    AdwBreakpointBin,
    AdwButton,
    AdwButtonContent,
    AdwCalendar,
    AdwColumnView,
    AdwDropdown,
    AdwEntry,
    AdwHeaderBar,
    AdwHeaderBarEnd,
    AdwHeaderBarTitle,
    AdwHeaderSuffix,
    AdwIcon,
    AdwLevelBar,
    AdwMenuButton,
    AdwMenuItem,
    AdwNavigationPage,
    AdwNavigationView,
    AdwOption,
    AdwPopover,
    AdwPopoverMenu,
    AdwPopoverTrigger,
    AdwPreferencesGroup,
    AdwRowBody,
    AdwRowPrefix,
    AdwRowSuffix,
    AdwSearchEntry,
    AdwStatusPage,
    AdwToggle,
    AdwToggleGroup,
    AdwToolbarView,
    AdwTooltip,
    AdwTopBar,
    AdwViewStack,
    AdwViewStackPage,
    AdwViewSwitcher,
    AdwViewSwitcherBar,
    AdwWindowTitle,
    CdkTableModule,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <adw-breakpoint-bin class="demo-chart" #bin="adwBreakpointBin">
      <!-- Registers the one breakpoint: the bin's currentBreakpoint is set while it matches. -->
      <ng-container *adwBreakpoint="'max-width: 550sp'" />
      @let narrow = !!bin.currentBreakpoint();
      <adw-navigation-view class="demo-grow" [(navigationStack)]="stack">
        <!-- Ward list -->
        <adw-navigation-page title="Ward 4B" tag="ward">
          <adw-toolbar-view class="demo-grow">
            <adw-header-bar adwTopBar>
              <button adw-button adwHeaderBarEnd [attr.aria-label]="'Notifications, ' + unread() + ' unread'" adwTooltip="Notifications"
                      [adwPopoverTrigger]="notifications">
                <adw-icon name="bell-symbolic" />
                @if (unread()) {
                  <span class="demo-count numeric" aria-hidden="true">{{ unread() }}</span>
                }
              </button>
            </adw-header-bar>
            <div class="demo-list">
              <adw-search-entry (searchChanged)="query.set($event)">
                <input adw-entry type="search" aria-label="Search patient, MRN or bed" placeholder="Search patient, MRN or bed" />
              </adw-search-entry>
              @if (patients().length) {
                <adw-boxed-list>
                  @for (p of patients(); track p.id) {
                    <adw-action-row [title]="p.name" [subtitle]="'Bed ' + p.bed + ' · MRN ' + p.mrn" activatable (activated)="openChart(p)">
                      <adw-avatar adwRowPrefix [text]="p.name" showInitials [size]="32" />
                      @if (p.news >= 5) {
                        <adw-icon adwRowSuffix name="dialog-warning-symbolic" label="Deteriorating" adwTooltip="Early warning score {{ p.news }}" class="warning" />
                      }
                      <adw-icon adwRowSuffix name="go-next-symbolic" />
                    </adw-action-row>
                  }
                </adw-boxed-list>
              } @else {
                <adw-status-page compact iconName="edit-find-symbolic" title="No Matching Patients" />
              }
            </div>
          </adw-toolbar-view>
        </adw-navigation-page>

        <!-- Chart -->
        <adw-navigation-page [title]="patient()?.name ?? 'Chart'" tag="chart">
          <adw-toolbar-view class="demo-grow" topBarStyle="raised" bottomBarStyle="raised">
            <adw-header-bar adwTopBar>
              @if (narrow) {
                <adw-window-title adwHeaderBarTitle [title]="patient()?.name ?? ''" [subtitle]="sectionTitle()" />
              } @else {
                <adw-view-switcher adwHeaderBarTitle [stack]="chartStack" policy="wide" aria-label="Chart sections" />
              }
              <button adw-menu-button adwHeaderBarEnd iconName="view-more-symbolic" aria-label="More sections" adwTooltip="More sections" [menu]="more"></button>
              <button adw-button adwHeaderBarEnd aria-label="Next patient" adwTooltip="Next patient" (click)="nextPatient()">
                <adw-icon name="go-down-symbolic" />
              </button>
            </adw-header-bar>

            <adw-banner adwTopBar title="Patient is on isolation for contact precautions. Use appropriate PPE."
                        buttonLabel="Acknowledge" [revealed]="contactBanner()" (buttonClicked)="acknowledge()" />

            <adw-view-stack #chartStack [(activePage)]="section" (activePageChange)="log.log('Patient Chart', 'section', $event)">
              <adw-view-stack-page name="summary" title="Summary" iconName="cardiology-symbolic">
              </adw-view-stack-page>

              <adw-view-stack-page name="results" title="Results" iconName="beaker-symbolic" [badgeNumber]="abnormal">
                <div class="demo-page">
                  <table adw-column-view dataTable showRowSeparators [dataSource]="results" aria-label="Latest results">
                    <ng-container cdkColumnDef="test">
                      <th cdk-header-cell *cdkHeaderCellDef>Test</th>
                      <td cdk-cell *cdkCellDef="let r">{{ r.test }}</td>
                    </ng-container>
                    <ng-container cdkColumnDef="value">
                      <th cdk-header-cell *cdkHeaderCellDef>Value</th>
                      <td cdk-cell *cdkCellDef="let r" class="numeric" [class.error]="r.flag">
                        {{ r.value }} @if (r.flag) { <strong>{{ r.flag }}</strong> }
                      </td>
                    </ng-container>
                    <ng-container cdkColumnDef="range">
                      <th cdk-header-cell *cdkHeaderCellDef>Reference</th>
                      <td cdk-cell *cdkCellDef="let r" class="numeric dimmed">{{ r.range }}</td>
                    </ng-container>
                    <ng-container cdkColumnDef="time">
                      <th cdk-header-cell *cdkHeaderCellDef>Collected</th>
                      <td cdk-cell *cdkCellDef="let r" class="numeric">{{ r.time }}</td>
                    </ng-container>
                    <tr cdk-header-row *cdkHeaderRowDef="resultColumns"></tr>
                    <tr cdk-row *cdkRowDef="let r; columns: resultColumns"></tr>
                  </table>
                </div>
              </adw-view-stack-page>

              <adw-view-stack-page name="medications" title="Medications" iconName="pill-symbolic">
                <div class="demo-page">
                  <adw-preferences-group title="Medications" [description]="medications.length + ' on the medication list'">
                    @for (m of medications; track m.name) {
                      <adw-action-row [title]="m.name" [subtitle]="'Start ' + m.start">
                        <span adwRowSuffix class="demo-badge" [class.success]="m.status === 'Active'" [class.warning]="m.status !== 'Active'">{{ m.status }}</span>
                      </adw-action-row>
                    }
                  </adw-preferences-group>
                </div>
              </adw-view-stack-page>

              <adw-view-stack-page name="orders" title="Orders" iconName="checklist-symbolic" [needsAttention]="unsigned() > 0">
                <div class="demo-page">
                  <adw-preferences-group title="Orders" [description]="unsigned() + ' awaiting signature'">
                    @for (o of orders(); track o.id) {
                      <adw-action-row [title]="o.name" [subtitle]="o.detail">
                        @if (o.signed) {
                          <span adwRowSuffix class="demo-badge success">Signed</span>
                        } @else {
                          <button adw-button adwRowSuffix variant="suggested" (click)="sign(o)">Sign</button>
                        }
                      </adw-action-row>
                    }
                  </adw-preferences-group>
                </div>
              </adw-view-stack-page>

              <adw-view-stack-page name="flowsheet" title="Flowsheet" iconName="flowsheet-symbolic">
                <div class="demo-page demo-wide">
                  <div class="demo-row">
                    <adw-toggle-group aria-label="Time span" [(active)]="span" (activeChange)="log.log('Patient Chart', 'flowsheet span', $event)">
                      <button adw-toggle name="12">12h</button>
                      <button adw-toggle name="24">24h</button>
                      <button adw-toggle name="48">48h</button>
                      <button adw-toggle name="72">72h</button>
                    </adw-toggle-group>
                    <button adw-button [adwPopoverTrigger]="datePop" [attr.aria-label]="'Flowsheet date, ' + formatDate(flowDate())">
                      <adw-button-content icon="calendar-symbolic" [label]="formatDate(flowDate())" />
                    </button>
                  </div>
                  @if (false) {<div class="demo-scroll">
                    <table adw-column-view showColumnSeparators showRowSeparators [dataSource]="flowsheet" aria-label="Flowsheet">
                      <ng-container cdkColumnDef="parameter" sticky>
                        <th cdk-header-cell *cdkHeaderCellDef>Parameter</th>
                        <th cdk-cell *cdkCellDef="let row" scope="row" class="demo-param">{{ row.parameter }}</th>
                      </ng-container>
                      @for (slot of slots(); track slot.index) {
                        <ng-container [cdkColumnDef]="'t' + slot.index">
                          <th cdk-header-cell *cdkHeaderCellDef class="numeric">{{ slot.label }}</th>
                          <td cdk-cell *cdkCellDef="let row" class="numeric" [class.demo-flag]="outOfRange(row, slot.index)">
                            {{ reading(row, slot.index) }}
                            @if (outOfRange(row, slot.index)) { <span class="visually-hidden">(out of range)</span> }
                          </td>
                        </ng-container>
                      }
                      <tr cdk-header-row *cdkHeaderRowDef="flowColumns()"></tr>
                      <tr cdk-row *cdkRowDef="let row; columns: flowColumns()"></tr>
                    </table>
                  </div>}
                </div>
              </adw-view-stack-page>

              <adw-view-stack-page name="documents" title="Documents" iconName="document-open-symbolic" [visible]="false">
                <adw-status-page iconName="document-open-symbolic" title="Documents" compact
                                 description="A view stack page hidden from the switchers (visible = false), opened from the More menu">
                  <button adw-button pill (click)="section.set('summary')">Back to Summary</button>
                </adw-status-page>
              </adw-view-stack-page>
            </adw-view-stack>
            <adw-view-switcher-bar adwBottomBar [stack]="chartStack" [reveal]="narrow" aria-label="Chart sections" />
          </adw-toolbar-view>
        </adw-navigation-page>
      </adw-navigation-view>
    </adw-breakpoint-bin>

    <adw-popover #alertPop aria-label="Patient alert">
      <div class="demo-pop">
        <span class="heading" [class.error]="shownAlert()?.tone === 'error'" [class.warning]="shownAlert()?.tone === 'warning'" [class.success]="shownAlert()?.tone === 'success'" [class.accent]="shownAlert()?.tone === 'accent'">{{ shownAlert()?.label }}</span>
        <span>{{ shownAlert()?.detail }}</span>
      </div>
    </adw-popover>

    <adw-popover #datePop aria-label="Flowsheet date">
      <adw-calendar [value]="flowDate()" [max]="today" (valueChange)="pickDate($event, datePop)" />
    </adw-popover>

    <adw-popover #notifications aria-label="Notifications">
      <div class="demo-pop">
        <span class="heading">Notifications</span>
        <adw-boxed-list>
          @for (n of notices(); track n.id) {
            <adw-action-row [title]="n.title" [subtitle]="n.patient.name" activatable (activated)="openNotice(n.id, notifications)">
              @if (!n.read) {
                <adw-icon adwRowPrefix name="dot-medium-symbolic" class="accent" label="Unread" />
              }
            </adw-action-row>
          }
        </adw-boxed-list>
      </div>
    </adw-popover>

    <adw-popover-menu #more aria-label="More sections">
      <button adw-menu-item (activated)="section.set('documents')">Documents</button>
      <button adw-menu-item (activated)="log.log('Patient Chart', 'More: Care Plan')">Care Plan</button>
      <button adw-menu-item (activated)="log.log('Patient Chart', 'More: Patient Education')">Patient Education</button>
    </adw-popover-menu>
  `,
  styles: `
    .demo-chart { display: flex; flex-direction: column; block-size: calc(100dvh - 47px); min-block-size: 480px; }
    .demo-grow { flex: 1 1 auto; min-block-size: 0; }
    .demo-list { display: grid; align-content: start; gap: 12px; padding: 12px; max-inline-size: 600px; margin-inline: auto; inline-size: 100%; box-sizing: border-box; }
    .demo-count { margin-inline-start: 4px; font-weight: bold; }
    .demo-patient { display: flex; flex-wrap: wrap; gap: 12px 18px; align-items: center; padding: 12px 18px; }
    .demo-patient-name { display: grid; gap: 2px; flex: 1 1 200px; min-inline-size: 0; }
    .demo-patient-name h2 { margin: 0; }
    .demo-chips { display: flex; flex-wrap: wrap; gap: 6px; }
    .demo-encounter { min-inline-size: 220px; }

    /* Chips and badges: the library's .error/.warning/.success/.accent set --accent-color. */
    .demo-chip.demo-chip { color: var(--accent-color, inherit); background: color-mix(in oklab, currentColor 12%, transparent); }
    .demo-chip:not(.error, .warning, .success, .accent) { color: inherit; }
    .demo-badge {
      display: inline-block;
      padding: 2px 10px;
      border-radius: 999px;
      border: 1px solid transparent;
      font-size: 0.85em;
      font-weight: bold;
      color: var(--accent-color);
      background: color-mix(in oklab, currentColor 14%, transparent);
    }
    .demo-badge:not(.error, .warning, .success, .accent) { color: inherit; }

    .demo-dash {
      display: grid;
      gap: 24px;
      grid-template-columns: repeat(auto-fill, minmax(min(100%, 340px), 1fr));
      align-items: start;
      padding: 18px 12px 36px;
    }
    .demo-group-head { display: flex; justify-content: space-between; align-items: baseline; gap: 12px; }
    .demo-group-head h3 { margin: 0; }
    .demo-tiles { display: grid; gap: 8px; grid-template-columns: repeat(auto-fit, minmax(120px, 1fr)); }
    .demo-tile { display: grid; gap: 2px; padding: 12px; }
    .demo-tile-value { display: flex; align-items: center; gap: 6px; }
    .demo-wide { max-inline-size: none; }
    .demo-scroll { overflow: auto; }
    .demo-param { text-align: start; white-space: nowrap; }
    .demo-flag { color: var(--error-color); font-weight: bold; background: color-mix(in oklab, var(--error-bg-color) 14%, transparent); }
    .demo-pop { display: grid; gap: 8px; padding: 6px; max-inline-size: 320px; }

    @media (forced-colors: active) {
      .demo-badge { border-color: CanvasText; }
      .demo-flag { text-decoration: underline; }
    }
  `,
})
export class ChartPage {
  protected readonly log = inject(EventLog);
  private readonly alerts = inject(AdwAlertDialogService);
  private readonly toasts = inject(AdwToastService);

  protected readonly today = new Date();
  protected readonly stack = signal<string[]>(['ward']);
  protected readonly query = signal('');
  protected readonly patient = signal<Patient | null>(null);
  protected readonly section = signal<string | null>('summary');
  protected readonly encounter = signal<string | null>('ed');
  protected readonly shownAlert = signal<PatientAlert | null>(null);
  protected readonly contactBanner = signal(false);
  protected readonly span = signal<string | null>('24');
  protected readonly flowDate = signal<Date>(new Date());

  protected readonly results = RESULTS;
  protected readonly recentResults = RESULTS.slice(0, 5);
  protected readonly resultColumns = ['test', 'value', 'range', 'time'];
  protected readonly abnormal = RESULTS.filter((r) => r.flag).length;
  protected readonly vitals = VITALS;
  protected readonly problems = PROBLEMS;
  protected readonly medications = MEDICATIONS;
  protected readonly activeMedications = MEDICATIONS.filter((m) => m.status === 'Active');
  protected readonly allergies = ALLERGIES;
  protected readonly careTeam = CARE_TEAM;
  protected readonly flowsheet = FLOWSHEET;
  protected readonly orders = signal<Order[]>([]);
  protected readonly unsigned = computed(() => this.orders().filter((o) => !o.signed).length);

  protected readonly notices = signal([
    { id: 1, title: 'Critical result: WBC 12.4', patient: PATIENTS[0]!, read: false },
    { id: 2, title: 'Early warning score 6', patient: PATIENTS[2]!, read: false },
    { id: 3, title: 'Order needs co-signature', patient: PATIENTS[1]!, read: false },
  ]);
  protected readonly unread = computed(() => this.notices().filter((n) => !n.read).length);
  protected readonly sectionTitle = computed(() => SECTION_TITLES[this.section() ?? ''] ?? '');

  protected readonly patients = computed(() => {
    const q = this.query().trim().toLowerCase();
    return q ? PATIENTS.filter((p) => `${p.name} ${p.mrn} ${p.bed}`.toLowerCase().includes(q)) : PATIENTS;
  });

  private readonly timeFormat = new Intl.DateTimeFormat(undefined, { hour: '2-digit', minute: '2-digit' });
  private readonly dateFormat = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' });

  /** The four-hourly slots for the chosen span, ending with the next two (not taken yet). */
  protected readonly slots = computed(() => {
    const count = Number(this.span() ?? '24') / 4 + 2;
    const total = FLOWSHEET[0]!.readings.length;
    const last = new Date(this.flowDate());
    last.setHours(22, 0, 0, 0);
    return Array.from({ length: count }, (_, i) => {
      const index = total - count + i;
      const at = new Date(last.getTime() - (total - 1 - index) * 4 * 3_600_000);
      return { index, label: this.timeFormat.format(at) };
    });
  });
  protected readonly flowColumns = computed(() => ['parameter', ...this.slots().map((s) => 't' + s.index)]);

  protected formatDate(d: Date): string {
    return this.dateFormat.format(d);
  }

  protected age(dob: Date | undefined): number {
    if (!dob) return 0;
    const now = new Date();
    const had = now.getMonth() > dob.getMonth() || (now.getMonth() === dob.getMonth() && now.getDate() >= dob.getDate());
    return now.getFullYear() - dob.getFullYear() - (had ? 0 : 1);
  }

  protected reading(row: FlowRow, index: number): string {
    const v = row.readings[index];
    return v === null || v === undefined ? '–' : typeof v === 'number' ? v.toFixed(row.digits) : v;
  }

  protected outOfRange(row: FlowRow, index: number): boolean {
    const v = row.readings[index];
    return typeof v === 'number' && (v < row.low || v > row.high);
  }

  protected pickDate(date: Date | null, popover: AdwPopover): void {
    if (!date) return;
    this.flowDate.set(date);
    popover.open.set(false);
    this.log.log('Patient Chart', 'flowsheet date', this.formatDate(date));
  }

  protected openNotice(id: number, popover: AdwPopover): void {
    const notice = this.notices().find((n) => n.id === id);
    this.notices.update((list) => list.map((n) => (n.id === id ? { ...n, read: true } : n)));
    popover.open.set(false);
    if (notice) this.openChart(notice.patient);
  }

  protected acknowledge(): void {
    this.contactBanner.set(false);
    this.log.log('Patient Chart', 'contact precautions acknowledged');
  }

  protected openChart(p: Patient): void {
    this.patient.set(p);
    this.section.set('summary');
    this.contactBanner.set(p.alerts.includes(CONTACT));
    this.orders.set([
      { id: 1, name: 'Enoxaparin 40 mg', detail: 'Subcutaneous, once daily', signed: false },
      { id: 2, name: 'Potassium chloride 20 mmol', detail: 'Oral, twice daily', signed: false },
      { id: 3, name: 'Full blood count', detail: 'Tomorrow 06:00', signed: true },
    ]);
    if (this.stack().at(-1) !== 'chart') this.stack.set(['ward', 'chart']);
    this.log.log('Patient Chart', 'opened chart', p.name);
  }

  protected nextPatient(): void {
    const i = PATIENTS.findIndex((p) => p.id === this.patient()?.id);
    this.openChart(PATIENTS[(i + 1) % PATIENTS.length]!);
  }

  protected async sign(order: Order): Promise<void> {
    const p = this.patient();
    const allergy = p?.alerts.find((a) => a.tone === 'error');
    const response = await this.alerts.choose({
      heading: 'Sign Order?',
      body: `${order.name} for ${p?.name ?? 'this patient'}${allergy ? ` (${allergy.label})` : ''}.`,
      responses: [
        { id: 'cancel', label: 'Cancel' },
        { id: 'sign', label: 'Sign', appearance: 'suggested' },
      ],
      defaultResponse: 'sign',
      closeResponse: 'cancel',
    });
    this.log.log('Patient Chart', 'sign dialog', response);
    if (response !== 'sign') return;
    this.setSigned(order.id, true);
    const toast = this.toasts.add({ title: `${order.name} signed`, buttonLabel: 'Undo' });
    toast.buttonClicked.subscribe(() => {
      this.setSigned(order.id, false);
      this.log.log('Patient Chart', 'sign undone', order.name);
    });
  }

  private setSigned(id: number, signed: boolean): void {
    this.orders.update((list) => list.map((o) => (o.id === id ? { ...o, signed } : o)));
  }
}
