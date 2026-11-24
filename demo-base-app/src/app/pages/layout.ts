// SPDX-License-Identifier: LGPL-3.0-or-later
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { AdwBreakpoint, AdwDropTarget, BreakpointService, type AdwDropEvent } from 'adwaita-clinical';
import { AdwAvatar } from 'adwaita-clinical/avatar';
import { AdwCard, AdwFrame, AdwSeparator } from 'adwaita-clinical/card';
import { AdwCarousel, AdwCarouselIndicatorDots, AdwCarouselIndicatorLines } from 'adwaita-clinical/carousel';
import { AdwEntry } from 'adwaita-clinical/entry';
import { AdwExpander, AdwExpanderLabel } from 'adwaita-clinical/expander';
import { AdwHeaderBar } from 'adwaita-clinical/header-bar';
import { AdwIcon } from 'adwaita-clinical/icon';
import {
  AdwBreakpointBin,
  AdwClamp,
  AdwFadingLabel,
  AdwFlowBox,
  AdwFlowBoxChild,
  AdwLayout,
  AdwLayoutChild,
  AdwLayoutSlot,
  AdwMultiLayoutView,
  AdwScrolledWindow,
  AdwWrapBox,
} from 'adwaita-clinical/layout';
import { AdwActionRow, AdwBoxedList, AdwListBox } from 'adwaita-clinical/list';
import { AdwPaned, AdwPanedEnd, AdwPanedStart } from 'adwaita-clinical/paned';
import { AdwScale } from 'adwaita-clinical/scale';
import { AdwStatusPage } from 'adwaita-clinical/status-page';
import { AdwBottomBar, AdwToolbarView, AdwTopBar } from 'adwaita-clinical/toolbar-view';

@Component({
  selector: 'demo-layout-page',
  imports: [
    AdwActionRow,
    AdwAvatar,
    AdwBottomBar,
    AdwBoxedList,
    AdwBreakpoint,
    AdwBreakpointBin,
    AdwCard,
    AdwCarousel,
    AdwCarouselIndicatorDots,
    AdwCarouselIndicatorLines,
    AdwClamp,
    AdwEntry,
    AdwDropTarget,
    AdwExpander,
    AdwExpanderLabel,
    AdwFadingLabel,
    AdwFlowBox,
    AdwFlowBoxChild,
    AdwFrame,
    AdwHeaderBar,
    AdwIcon,
    AdwLayout,
    AdwLayoutChild,
    AdwLayoutSlot,
    AdwListBox,
    AdwMultiLayoutView,
    AdwPaned,
    AdwPanedEnd,
    AdwPanedStart,
    AdwScale,
    AdwScrolledWindow,
    AdwSeparator,
    AdwStatusPage,
    AdwToolbarView,
    AdwTopBar,
    AdwWrapBox,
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
          <button adw-card class="demo-pad">
            <span class="heading">Activatable card</span>
            <span class="dimmed">The whole card is one button</span>
          </button>
          <button adw-card class="demo-pad" [(active)]="cardOn">
            <span class="heading">Toggle card</span>
            <span class="dimmed">aria-pressed = {{ cardOn() }}</span>
          </button>
          <adw-frame label="Frame with label">
            <p class="demo-pad">A named group with a border.</p>
          </adw-frame>
        </div>
        <hr adw-separator />
      </section>

      <section class="demo-section" aria-labelledby="ly-avatar">
        <h2 class="title-4" id="ly-avatar">Avatars and fading labels</h2>
        <div class="demo-row">
          <adw-avatar text="Ada Lovelace" showInitials [size]="64" />
          <adw-avatar text="Ben Franklin" showInitials [size]="48" />
          <adw-avatar text="Imani Okafor" showInitials [size]="32" />
          <adw-avatar text="Zoë Ångström" showInitials [size]="24" />
          <adw-avatar [size]="48" />
        </div>
        <div class="demo-fade">
          <adw-fading-label label="Enoxaparin 40 mg subcutaneously once daily for fourteen days or until fully mobile" />
          <adw-fading-label label="Enoxaparin 40 mg subcutaneously once daily for fourteen days or until fully mobile" [align]="1" />
        </div>
      </section>

      <section class="demo-section" aria-labelledby="ly-expander">
        <h2 class="title-4" id="ly-expander">Expander</h2>
        <adw-expander label="Medication history" [(expanded)]="expanded">
          <p>Penicillin allergy recorded 2019. Statin started 2022. No anticoagulants.</p>
        </adw-expander>
        <adw-expander>
          <span adwExpanderLabel class="heading">Problems <span class="dimmed numeric">(3)</span></span>
          <p>Type 2 diabetes, hypertension, chronic kidney disease stage 2.</p>
        </adw-expander>
      </section>

      <section class="demo-section" aria-labelledby="ly-breakpoints">
        <h2 class="title-4" id="ly-breakpoints">Breakpoint service</h2>
        <p class="dimmed">Window conditions read as signals, in libadwaita's breakpoint syntax; resize the window.</p>
        <adw-boxed-list>
          @for (condition of conditions; track condition) {
            <adw-action-row [title]="condition" [subtitle]="breakpoints.matches(condition)() ? 'Matches' : 'Does not match'" property />
          }
        </adw-boxed-list>
      </section>

      <section class="demo-section" aria-labelledby="ly-drop">
        <h2 class="title-4" id="ly-drop">Drop target</h2>
        <p class="dimmed">Drop text or files from this page or another app; the row highlights while a drop is accepted.</p>
        <adw-boxed-list>
          <adw-action-row title="Attachments" iconName="folder-symbolic" [subtitle]="dropped()"
                          [adwDropTarget]="['Files', 'text/plain', 'text/uri-list']" (dropped)="onDrop($event)" />
        </adw-boxed-list>
        <p class="dimmed demo-draggable" draggable="true"
           (dragstart)="$event.dataTransfer?.setData('text/plain', 'Discharge letter.pdf')">Drag this sentence onto the row.</p>
      </section>

      <section class="demo-section" aria-labelledby="ly-clamp">
        <h2 class="title-4" id="ly-clamp">Clamp</h2>
        <p class="dimmed">Clamped to 400 px with a 200 px tightening threshold; resize the window to watch the margins.</p>
        <div class="demo-stage">
          <adw-clamp [maximumSize]="400" [tighteningThreshold]="200">
            <adw-boxed-list>
              <adw-action-row title="Clamped content" subtitle="At most 400 px wide" />
            </adw-boxed-list>
          </adw-clamp>
        </div>
      </section>

      <section class="demo-section" aria-labelledby="ly-wrap">
        <h2 class="title-4" id="ly-wrap">Wrap box and flow box</h2>
        <adw-wrap-box [childSpacing]="6" [lineSpacing]="6">
          @for (tag of tags; track tag) {
            <span class="card demo-tag">{{ tag }}</span>
          }
        </adw-wrap-box>
        <adw-flow-box selectionMode="single" homogeneous [maxChildrenPerLine]="4" [columnSpacing]="6" [rowSpacing]="6"
                      aria-label="Beds" [(value)]="bed">
          @for (b of beds; track b) {
            <adw-flow-box-child [value]="b">
              <div class="demo-bed"><adw-icon name="bed-symbolic" /> {{ b }}</div>
            </adw-flow-box-child>
          }
        </adw-flow-box>
      </section>

      <section class="demo-section" aria-labelledby="ly-paned">
        <h2 class="title-4" id="ly-paned">Paned</h2>
        <p class="dimmed">Drag the divider, or focus it and use the arrow keys; F8 jumps between panes.</p>
        <adw-paned class="demo-stage demo-paned" [(position)]="panePosition" [shrinkStartChild]="false" label="Resize patient list">
          <adw-list-box adwPanedStart selectionMode="single" aria-label="Patients" class="demo-scroll">
            @for (p of patients; track p) {
              <adw-action-row [title]="p" subtitle="Ward 4B" [value]="p" />
            }
          </adw-list-box>
          <div adwPanedEnd class="view demo-pad">Position: {{ panePosition() ?? 'natural' }} px</div>
        </adw-paned>
      </section>

      <section class="demo-section" aria-labelledby="ly-scroll">
        <h2 class="title-4" id="ly-scroll">Scrolled window</h2>
        <div adwScrolledWindow [undershoot]="['top', 'bottom']" class="demo-stage demo-scrolled">
          @for (p of patients; track p) {
            <p class="demo-pad">{{ p }} – scroll to see the undershoot shades at the edges.</p>
          }
        </div>
      </section>

      <section class="demo-section" aria-labelledby="ly-carousel">
        <h2 class="title-4" id="ly-carousel">Carousel</h2>
        <adw-carousel #carousel label="Patient summary" [spacing]="12" allowLongSwipes class="demo-carousel">
          <adw-status-page iconName="heart-symbolic" title="Vitals" description="Stable overnight" compact />
          <adw-status-page iconName="beaker-symbolic" title="Results" description="3 new results" compact />
          <adw-status-page iconName="pill-symbolic" title="Medications" description="2 to sign" compact />
        </adw-carousel>
        <adw-carousel-indicator-dots [carousel]="carousel" />
        <adw-carousel-indicator-lines [carousel]="carousel" />
      </section>

      <section class="demo-section" aria-labelledby="ly-bin">
        <h2 class="title-4" id="ly-bin">Breakpoint bin and multi-layout view</h2>
        <p class="dimmed">Set the bin's width: under 500 px the layout switches and the filter keeps its text and focus.</p>
        <label class="demo-field">
          <span>Bin width: {{ binWidth() }} px</span>
          <input type="range" adw-scale [min]="240" [max]="800" [step]="20" [(value)]="binWidth" />
        </label>
        <adw-breakpoint-bin #bin="adwBreakpointBin" class="demo-stage demo-bin" [style.inline-size.px]="binWidth()">
          <adw-multi-layout-view [layoutName]="(bin.size()?.width ?? 1000) <= 500 ? 'narrow' : 'wide'">
            <ng-template adwLayout="wide">
              <div class="demo-wide-layout">
                <div class="sidebar-pane demo-pad"><adw-layout-slot slotId="sidebar" /></div>
                <adw-layout-slot slotId="content" />
              </div>
            </ng-template>
            <ng-template adwLayout="narrow">
              <adw-toolbar-view bottomBarStyle="raised" class="demo-fill-block">
                <adw-header-bar adwTopBar [showTitle]="false" />
                <adw-layout-slot slotId="content" />
                <div adwBottomBar class="demo-pad"><adw-layout-slot slotId="sidebar" /></div>
              </adw-toolbar-view>
            </ng-template>
            <ng-template adwLayoutChild="sidebar">
              <input adw-entry class="demo-filter" aria-label="Filter" placeholder="Filter" />
            </ng-template>
            <ng-template adwLayoutChild="content">
              <div class="demo-center"><span class="title-2">{{ (bin.size()?.width ?? 1000) <= 500 ? 'Narrow' : 'Wide' }} layout</span></div>
            </ng-template>
          </adw-multi-layout-view>
        </adw-breakpoint-bin>
        <adw-breakpoint-bin class="demo-stage demo-pad" [style.inline-size.px]="binWidth()">
          <p *adwBreakpoint="'max-width: 400px'; else roomy">≤ 400 px: compact vitals</p>
          <ng-template #roomy><p>&gt; 400 px: full vitals with trends</p></ng-template>
        </adw-breakpoint-bin>
      </section>
    </div>
  `,
  styles: `
    .demo-pad { padding: 12px; }
    .demo-draggable { cursor: grab; }
    button[adw-card].demo-pad { display: grid; gap: 4px; justify-items: start; }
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

  protected onDrop(event: AdwDropEvent): void {
    const files = event.dataTransfer.files;
    if (files.length) {
      this.dropped.set(`${files.length} file${files.length === 1 ? '' : 's'}: ${[...files].map((f) => f.name).join(', ')}`);
      return;
    }
    const text = event.dataTransfer.getData('text/plain') || event.dataTransfer.getData('text/uri-list');
    this.dropped.set(text ? `Text: ${text.slice(0, 80)}` : 'Dropped');
  }

}
