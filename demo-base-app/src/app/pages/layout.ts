// SPDX-License-Identifier: LGPL-3.0-or-later
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { CpuiBreakpoint, CpuiDropTarget, BreakpointService, type CpuiDropEvent } from 'commonpoint-health-coreui';
import { CpuiAvatar } from 'commonpoint-health-coreui/avatar';
import { CpuiCard, CpuiFrame, CpuiSeparator } from 'commonpoint-health-coreui/card';
import { CpuiCarousel, CpuiCarouselIndicatorDots, CpuiCarouselIndicatorLines } from 'commonpoint-health-coreui/carousel';
import { CpuiEntry } from 'commonpoint-health-coreui/entry';
import { CpuiExpander, CpuiExpanderLabel } from 'commonpoint-health-coreui/expander';
import { CpuiHeaderBar } from 'commonpoint-health-coreui/header-bar';
import { CpuiIcon } from 'commonpoint-health-coreui/icon';
import {
  CpuiBreakpointBin,
  CpuiClamp,
  CpuiFadingLabel,
  CpuiFlowBox,
  CpuiFlowBoxChild,
  CpuiLayout,
  CpuiLayoutChild,
  CpuiLayoutSlot,
  CpuiMultiLayoutView,
  CpuiScrolledWindow,
  CpuiWrapBox,
} from 'commonpoint-health-coreui/layout';
import { CpuiActionRow, CpuiBoxedList, CpuiListBox } from 'commonpoint-health-coreui/list';
import { CpuiPaned, CpuiPanedEnd, CpuiPanedStart } from 'commonpoint-health-coreui/paned';
import { CpuiScale } from 'commonpoint-health-coreui/scale';
import { CpuiStatusPage } from 'commonpoint-health-coreui/status-page';
import { CpuiBottomBar, CpuiToolbarView, CpuiTopBar } from 'commonpoint-health-coreui/toolbar-view';

@Component({
  selector: 'demo-layout-page',
  imports: [
    CpuiActionRow,
    CpuiAvatar,
    CpuiBottomBar,
    CpuiBoxedList,
    CpuiBreakpoint,
    CpuiBreakpointBin,
    CpuiCard,
    CpuiCarousel,
    CpuiCarouselIndicatorDots,
    CpuiCarouselIndicatorLines,
    CpuiClamp,
    CpuiEntry,
    CpuiDropTarget,
    CpuiExpander,
    CpuiExpanderLabel,
    CpuiFadingLabel,
    CpuiFlowBox,
    CpuiFlowBoxChild,
    CpuiFrame,
    CpuiHeaderBar,
    CpuiIcon,
    CpuiLayout,
    CpuiLayoutChild,
    CpuiLayoutSlot,
    CpuiListBox,
    CpuiMultiLayoutView,
    CpuiPaned,
    CpuiPanedEnd,
    CpuiPanedStart,
    CpuiScale,
    CpuiScrolledWindow,
    CpuiSeparator,
    CpuiStatusPage,
    CpuiToolbarView,
    CpuiTopBar,
    CpuiWrapBox,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="demo-page">
      <section class="demo-section" aria-labelledby="ly-cards">
        <h2 class="title-4" id="ly-cards">Cards, frames and separators</h2>
        <div class="demo-columns">
          <div class="card demo-pad">
            <h3 class="heading">Static card</h3>
            <p>The global <code>.card</code> class on any element.</p>
          </div>
          <button cpui-card class="demo-pad">
            <span class="heading">Activatable card</span>
            <span class="dimmed">The whole card is one button</span>
          </button>
          <button cpui-card class="demo-pad" [(active)]="cardOn">
            <span class="heading">Toggle card</span>
            <span class="dimmed">aria-pressed = {{ cardOn() }}</span>
          </button>
          <cpui-frame label="Frame with label">
            <p class="demo-pad">A named group with a border.</p>
          </cpui-frame>
        </div>
        <hr cpui-separator />
      </section>

      <section class="demo-section" aria-labelledby="ly-avatar">
        <h2 class="title-4" id="ly-avatar">Avatars and fading labels</h2>
        <div class="demo-row">
          <cpui-avatar text="Ada Lovelace" showInitials [size]="64" />
          <cpui-avatar text="Ben Franklin" showInitials [size]="48" />
          <cpui-avatar text="Imani Okafor" showInitials [size]="32" />
          <cpui-avatar text="Zoë Ångström" showInitials [size]="24" />
          <cpui-avatar [size]="48" />
        </div>
        <div class="demo-fade">
          <cpui-fading-label label="Enoxaparin 40 mg subcutaneously once daily for fourteen days or until fully mobile" />
          <cpui-fading-label label="Enoxaparin 40 mg subcutaneously once daily for fourteen days or until fully mobile" [align]="1" />
        </div>
      </section>

      <section class="demo-section" aria-labelledby="ly-expander">
        <h2 class="title-4" id="ly-expander">Expander</h2>
        <cpui-expander label="Medication history" [(expanded)]="expanded">
          <p>Penicillin allergy recorded 2019. Statin started 2022. No anticoagulants.</p>
        </cpui-expander>
        <cpui-expander>
          <span cpuiExpanderLabel class="heading">Problems <span class="dimmed numeric">(3)</span></span>
          <p>Type 2 diabetes, hypertension, chronic kidney disease stage 2.</p>
        </cpui-expander>
      </section>

      <section class="demo-section" aria-labelledby="ly-breakpoints">
        <h2 class="title-4" id="ly-breakpoints">Breakpoint service</h2>
        <p class="dimmed">Window conditions read as signals, in libadwaita's breakpoint syntax; resize the window.</p>
        <cpui-boxed-list>
          @for (condition of conditions; track condition) {
            <cpui-action-row [title]="condition" [subtitle]="breakpoints.matches(condition)() ? 'Matches' : 'Does not match'" property />
          }
        </cpui-boxed-list>
      </section>

      <section class="demo-section" aria-labelledby="ly-drop">
        <h2 class="title-4" id="ly-drop">Drop target</h2>
        <p class="dimmed">Drop text or files from this page or another app; the row highlights while a drop is accepted.</p>
        <cpui-boxed-list>
          <cpui-action-row title="Attachments" iconName="folder-symbolic" [subtitle]="dropped()"
                          [cpuiDropTarget]="['Files', 'text/plain', 'text/uri-list']" (dropped)="onDrop($event)" />
        </cpui-boxed-list>
        <p class="dimmed demo-draggable" draggable="true"
           (dragstart)="$event.dataTransfer?.setData('text/plain', 'Discharge letter.pdf')">Drag this sentence onto the row.</p>
      </section>

      <section class="demo-section" aria-labelledby="ly-clamp">
        <h2 class="title-4" id="ly-clamp">Clamp</h2>
        <p class="dimmed">Clamped to 400 px with a 200 px tightening threshold; resize the window to watch the margins.</p>
        <div class="demo-stage">
          <cpui-clamp [maximumSize]="400" [tighteningThreshold]="200">
            <cpui-boxed-list>
              <cpui-action-row title="Clamped content" subtitle="At most 400 px wide" />
            </cpui-boxed-list>
          </cpui-clamp>
        </div>
      </section>

      <section class="demo-section" aria-labelledby="ly-wrap">
        <h2 class="title-4" id="ly-wrap">Wrap box and flow box</h2>
        <cpui-wrap-box [childSpacing]="6" [lineSpacing]="6">
          @for (tag of tags; track tag) {
            <span class="card demo-tag">{{ tag }}</span>
          }
        </cpui-wrap-box>
        <cpui-flow-box selectionMode="single" homogeneous [maxChildrenPerLine]="4" [columnSpacing]="6" [rowSpacing]="6"
                      aria-label="Beds" [(value)]="bed">
          @for (b of beds; track b) {
            <cpui-flow-box-child [value]="b">
              <div class="demo-bed"><cpui-icon name="bed-symbolic" /> {{ b }}</div>
            </cpui-flow-box-child>
          }
        </cpui-flow-box>
      </section>

      <section class="demo-section" aria-labelledby="ly-paned">
        <h2 class="title-4" id="ly-paned">Paned</h2>
        <p class="dimmed">Drag the divider, or focus it and use the arrow keys; F8 jumps between panes.</p>
        <cpui-paned class="demo-stage demo-paned" [(position)]="panePosition" [shrinkStartChild]="false" aria-label="Resize patient list">
          <cpui-list-box cpuiPanedStart selectionMode="single" aria-label="Patients" class="demo-scroll">
            @for (p of patients; track p) {
              <cpui-action-row [title]="p" subtitle="Ward 4B" [value]="p" />
            }
          </cpui-list-box>
          <div cpuiPanedEnd class="view demo-pad">Position: {{ panePosition() ?? 'natural' }} px</div>
        </cpui-paned>
      </section>

      <section class="demo-section" aria-labelledby="ly-scroll">
        <h2 class="title-4" id="ly-scroll">Scrolled window</h2>
        <div cpuiScrolledWindow [undershoot]="['top', 'bottom']" class="demo-stage demo-scrolled">
          @for (p of patients; track p) {
            <p class="demo-pad">{{ p }} – scroll to see the undershoot shades at the edges.</p>
          }
        </div>
      </section>

      <section class="demo-section" aria-labelledby="ly-carousel">
        <h2 class="title-4" id="ly-carousel">Carousel</h2>
        <cpui-carousel #carousel aria-label="Patient summary" [spacing]="12" class="demo-carousel">
          <cpui-status-page iconName="heart-symbolic" title="Vitals" description="Stable overnight" compact />
          <cpui-status-page iconName="beaker-symbolic" title="Results" description="3 new results" compact />
          <cpui-status-page iconName="pill-symbolic" title="Medications" description="2 to sign" compact />
        </cpui-carousel>
        <cpui-carousel-indicator-dots [carousel]="carousel" />
        <cpui-carousel-indicator-lines [carousel]="carousel" />
      </section>

      <section class="demo-section" aria-labelledby="ly-bin">
        <h2 class="title-4" id="ly-bin">Breakpoint bin and multi-layout view</h2>
        <p class="dimmed">Set the bin's width: under 500 px the layout switches and the filter keeps its text and focus.</p>
        <label class="demo-field">
          <span>Bin width: {{ binWidth() }} px</span>
          <input type="range" cpui-scale [min]="240" [max]="800" [step]="20" [(value)]="binWidth" />
        </label>
        <cpui-breakpoint-bin #bin="cpuiBreakpointBin" class="demo-stage demo-bin" [style.inline-size.px]="binWidth()">
          <cpui-multi-layout-view [layoutName]="(bin.size()?.width ?? 1000) <= 500 ? 'narrow' : 'wide'">
            <ng-template cpuiLayout="wide">
              <div class="demo-wide-layout">
                <div class="sidebar-pane demo-pad"><cpui-layout-slot slotId="sidebar" /></div>
                <cpui-layout-slot slotId="content" />
              </div>
            </ng-template>
            <ng-template cpuiLayout="narrow">
              <cpui-toolbar-view bottomBarStyle="raised" class="demo-fill-block">
                <cpui-header-bar cpuiTopBar [showTitle]="false" />
                <cpui-layout-slot slotId="content" />
                <div cpuiBottomBar class="demo-pad"><cpui-layout-slot slotId="sidebar" /></div>
              </cpui-toolbar-view>
            </ng-template>
            <ng-template cpuiLayoutChild="sidebar">
              <input cpui-entry class="demo-filter" aria-label="Filter" placeholder="Filter" />
            </ng-template>
            <ng-template cpuiLayoutChild="content">
              <div class="demo-center"><span class="title-2">{{ (bin.size()?.width ?? 1000) <= 500 ? 'Narrow' : 'Wide' }} layout</span></div>
            </ng-template>
          </cpui-multi-layout-view>
        </cpui-breakpoint-bin>
        <cpui-breakpoint-bin class="demo-stage demo-pad" [style.inline-size.px]="binWidth()">
          <p *cpuiBreakpoint="'max-width: 400px'; else roomy">≤ 400 px: compact vitals</p>
          <ng-template #roomy><p>&gt; 400 px: full vitals with trends</p></ng-template>
        </cpui-breakpoint-bin>
      </section>
    </div>
  `,
  styles: `
    .demo-pad { padding: 12px; }
    .demo-draggable { cursor: grab; }
    button[cpui-card].demo-pad { display: grid; gap: 4px; justify-items: start; }
    .demo-fade { display: grid; gap: 6px; inline-size: 240px; max-inline-size: 100%; }
    .demo-tag { padding: 4px 10px; }
    .demo-bed { display: flex; gap: 6px; align-items: center; padding: 12px; }
    .demo-paned { block-size: 260px; }
    .demo-scroll { overflow: auto; }
    .demo-scrolled { block-size: 160px; overflow: auto; }
    .demo-scrolled p { margin: 0; }
    .demo-carousel { block-size: 220px; }
    .demo-bin { block-size: 260px; max-inline-size: 100%; }
    .demo-wide-layout { display: grid; grid-template-columns: 200px 1fr; block-size: 100%; }
    .demo-fill-block { block-size: 100%; }
    .demo-filter { box-sizing: border-box; inline-size: 100%; }
    .demo-center { display: grid; place-items: center; block-size: 100%; min-block-size: 80px; }
  `,
})
export class LayoutPage {
  protected readonly breakpoints = inject(BreakpointService);
  protected readonly conditions = ['max-width: 600sp', 'max-width: 900sp', 'min-aspect-ratio: 4/3'];
  protected readonly dropped = signal('Nothing dropped yet');
  protected readonly cardOn = signal(false);
  protected readonly expanded = signal(false);
  protected readonly bed = signal<string | null>('B2');
  protected readonly panePosition = signal<number | null>(240);
  protected readonly binWidth = signal(640);
  protected readonly tags = ['Allergy', 'Fall risk', 'DNR', 'Isolation', 'Diabetic', 'Interpreter', 'Pacemaker', 'NPO'];
  protected readonly beds = ['A1', 'A2', 'A3', 'B1', 'B2', 'B3', 'C1', 'C2'];
  protected readonly patients = [
    'Ada Lovelace', 'Ben Franklin', 'Carmen Ruiz', 'Dmitri Volkov', 'Emeka Obi', 'Fatima Khan', 'Grace Hopper',
    'Hiro Tanaka',
  ];

  protected onDrop(event: CpuiDropEvent): void {
    const files = event.dataTransfer.files;
    if (files.length) {
      this.dropped.set(`${files.length} file${files.length === 1 ? '' : 's'}: ${[...files].map((f) => f.name).join(', ')}`);
      return;
    }
    const text = event.dataTransfer.getData('text/plain') || event.dataTransfer.getData('text/uri-list');
    this.dropped.set(text ? `Text: ${text.slice(0, 80)}` : 'Dropped');
  }

}
