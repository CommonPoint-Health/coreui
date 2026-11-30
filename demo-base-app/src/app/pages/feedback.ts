// SPDX-License-Identifier: LGPL-3.0-or-later
import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal, viewChild } from '@angular/core';
import { CpuiBadge, CpuiIndicatorBin } from 'commonpoint-health-coreui/badge';
import { CpuiBanner, type BannerVariant } from 'commonpoint-health-coreui/banner';
import { CpuiBottomSheet, CpuiBottomSheetBar, CpuiBottomSheetSheet } from 'commonpoint-health-coreui/bottom-sheet';
import { CpuiButton, CpuiButtonContent, CpuiToggleButton } from 'commonpoint-health-coreui/button';
import {
  CPUI_DIALOG_DATA,
  CpuiAlertDialog,
  CpuiAlertDialogRef,
  CpuiAlertDialogService,
  CpuiAlertExtraChild,
  CpuiDialog,
  CpuiDialogClose,
  CpuiDialogContent,
  CpuiDialogDefault,
  CpuiDialogRef,
  CpuiDialogService,
  type AlertResponse,
  type DialogPresentation,
} from 'commonpoint-health-coreui/dialog';
import { CpuiHeaderBar } from 'commonpoint-health-coreui/header-bar';
import { CpuiLevelBar } from 'commonpoint-health-coreui/level-bar';
import { CpuiIcon } from 'commonpoint-health-coreui/icon';
import { CpuiActionRow, CpuiBoxedList, CpuiEntryRow, CpuiRowPrefix, CpuiRowSuffix, CpuiSwitchRow } from 'commonpoint-health-coreui/list';
import { CpuiPopover, CpuiPopoverContent, CpuiPopoverTrigger } from 'commonpoint-health-coreui/popover';
import { CpuiProgressBar } from 'commonpoint-health-coreui/progress-bar';
import { CpuiAvatar } from 'commonpoint-health-coreui/avatar';
import { CpuiScale } from 'commonpoint-health-coreui/scale';
import { CpuiSkeleton } from 'commonpoint-health-coreui/skeleton';
import { CpuiSpinner } from 'commonpoint-health-coreui/spinner';
import { CpuiStatusPage, CpuiStatusPageImage } from 'commonpoint-health-coreui/status-page';
import { CpuiToast, CpuiToastService, type ToastVariant } from 'commonpoint-health-coreui/toast';
import { CpuiToggle, CpuiToggleGroup } from 'commonpoint-health-coreui/toggle-group';
import { CpuiToolbarView, CpuiTopBar } from 'commonpoint-health-coreui/toolbar-view';
import { CpuiTooltip } from 'commonpoint-health-coreui/tooltip';

/** Content of a dialog opened through CpuiDialogService: it injects its ref and data. */
@Component({
  selector: 'demo-allergy-dialog',
  imports: [CpuiBoxedList, CpuiButton, CpuiDialogClose, CpuiDialogDefault, CpuiEntryRow, CpuiHeaderBar, CpuiSwitchRow, CpuiToolbarView, CpuiTopBar],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <cpui-toolbar-view>
      <cpui-header-bar cpuiTopBar />
      <div class="demo-dialog-body">
        <cpui-boxed-list>
          <cpui-entry-row title="Substance" [(text)]="substance" />
          <cpui-switch-row title="Severe reaction" [(active)]="severe" />
        </cpui-boxed-list>
        <div class="demo-dialog-actions">
          <button cpui-button cpuiDialogClose>Cancel</button>
          <button cpui-button variant="suggested" cpuiDialogDefault (click)="save()">Save</button>
        </div>
      </div>
    </cpui-toolbar-view>
  `,
})
export class AllergyDialog {
  private readonly ref = inject<CpuiDialogRef<string>>(CpuiDialogRef);
  protected readonly substance = signal(inject<{ substance: string }>(CPUI_DIALOG_DATA).substance);
  protected readonly severe = signal(false);

  protected save(): void {
    this.ref.close(`${this.substance()}${this.severe() ? ' (severe)' : ''}`);
  }
}

@Component({
  selector: 'demo-feedback-page',
  imports: [
    CpuiActionRow,
    CpuiAlertDialog,
    CpuiAlertExtraChild,
    CpuiAvatar,
    CpuiBadge,
    CpuiBanner,
    CpuiBottomSheet,
    CpuiBottomSheetBar,
    CpuiBottomSheetSheet,
    CpuiBoxedList,
    CpuiButton,
    CpuiButtonContent,
    CpuiToggleButton,
    CpuiDialog,
    CpuiDialogClose,
    CpuiDialogContent,
    CpuiDialogDefault,
    CpuiEntryRow,
    CpuiHeaderBar,
    CpuiIcon,
    CpuiIndicatorBin,
    CpuiLevelBar,
    CpuiPopover,
    CpuiPopoverContent,
    CpuiPopoverTrigger,
    CpuiProgressBar,
    CpuiRowPrefix,
    CpuiRowSuffix,
    CpuiScale,
    CpuiSkeleton,
    CpuiSpinner,
    CpuiStatusPage,
    CpuiStatusPageImage,
    CpuiSwitchRow,
    CpuiToggle,
    CpuiToggleGroup,
    CpuiToolbarView,
    CpuiTooltip,
    CpuiTopBar,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <cpui-banner [title]="bannerTitles[bannerVariant()]" buttonLabel="Refresh" [variant]="bannerVariant()"
                buttonStyle="suggested" [revealed]="banner()" (buttonClicked)="refreshed()" />
    <div class="demo-page">
      <section class="demo-section" aria-labelledby="fb-toast">
        <h2 class="title-4" id="fb-toast">Toasts and banner</h2>
        <p class="dimmed">
          Toasts queue one at a time; high priority jumps the queue. Each is announced to screen readers. They show in the
          window's toast overlay, at the bottom of the content pane.
        </p>
        <div class="demo-row">
          <button cpui-button (click)="toast('Order signed')">Simple Toast</button>
          <button cpui-button (click)="undoToast()">Toast with Undo</button>
          <button cpui-button (click)="toast('Saved draft', 0)">Toast Until Dismissed</button>
          <button cpui-button (click)="toastObject()">Toast Object</button>
          <button cpui-button (click)="queue()">Queue Three</button>
          <button cpui-button variant="destructive" (click)="urgent()">High Priority</button>
          <button cpui-button (click)="banner.set(!banner())">{{ banner() ? 'Hide' : 'Show' }} Banner</button>
        </div>
        <p class="dimmed">
          Status variants colour the toast or banner and add an icon read before the message. Urgent (orange) and
          critical (pink) are the clinical levels; error (red) is for system errors; the <code>.urgent</code> and <code>.critical</code>
          classes colour any text: <span class="urgent">urgent</span>, <span class="critical">critical</span>.
        </p>
        <div class="demo-row demo-wrap">
          @for (v of variants; track v.variant) {
            <button cpui-button (click)="variantToast(v.variant, v.title)">{{ v.label }} Toast</button>
          }
        </div>
        <div class="demo-row demo-wrap">
          @for (v of bannerVariants; track v) {
            <button cpui-toggle-button [active]="bannerVariant() === v" (activeChange)="$event && showBanner(v)">
              {{ v === 'default' ? 'Default' : v[0].toUpperCase() + v.slice(1) }} Banner
            </button>
          }
        </div>
      </section>

      <section class="demo-section" aria-labelledby="fb-dialogs">
        <h2 class="title-4" id="fb-dialogs">Dialogs</h2>
        <div class="demo-row">
          <span id="fb-pres">Presentation</span>
          <cpui-toggle-group aria-labelledby="fb-pres" [(active)]="presentation">
            <button cpui-toggle name="auto">Auto</button>
            <button cpui-toggle name="floating">Floating</button>
            <button cpui-toggle name="bottom-sheet">Bottom sheet</button>
          </cpui-toggle-group>
        </div>
        <div class="demo-row">
          <button cpui-button (click)="templateOpen.set(true)">Template Dialog</button>
          <button cpui-button (click)="serviceDialog()">Service Dialog</button>
          <button cpui-button (click)="guardedOpen.set(true)">Dialog That Can Refuse to Close</button>
          <button cpui-button variant="destructive" (click)="alert()">Alert Dialog</button>
          <button cpui-button (click)="alertWithExtra()">Alert with Live Responses</button>
          <button cpui-button (click)="alertOpen.set(true)">Template Alert Dialog</button>
        </div>
        <p class="dimmed">Last result: {{ lastResult() }}</p>
      </section>

      <section class="demo-section" aria-labelledby="fb-popover">
        <h2 class="title-4" id="fb-popover">Popovers and tooltips</h2>
        <div class="demo-row">
          <button cpui-button [cpuiPopoverTrigger]="info">Popover</button>
          <button cpui-button [cpuiPopoverTrigger]="above">Popover Above</button>
          <button cpui-button [cpuiPopoverTrigger]="lazy">Lazy Popover</button>
          <button cpui-button cpuiTooltip="A tooltip below">Tooltip</button>
          <button cpui-button cpuiTooltip="Shown above" cpuiTooltipPosition="above">Tooltip Above</button>
        </div>
        <cpui-popover #info aria-label="Allergy details">
          <div class="demo-pop">
            <span class="heading">Penicillin</span>
            <span>Rash, 2019. Confirmed by allergist.</span>
            <button cpui-button (click)="info.openState.set(false)">Close</button>
          </div>
        </cpui-popover>
        <cpui-popover #above aria-label="Above" position="above">
          <div class="demo-pop">Opens above when there is room.</div>
        </cpui-popover>
        <cpui-popover #lazy aria-label="Lazy content">
          <ng-template cpuiPopoverContent>
            <div class="demo-pop">Created each time the popover opens, destroyed when it closes.</div>
          </ng-template>
        </cpui-popover>
      </section>

      <section class="demo-section" aria-labelledby="fb-progress">
        <h2 class="title-4" id="fb-progress">Progress, levels and spinners</h2>
        <label class="demo-field">
          <span>Value: {{ level() }}%</span>
          <input type="range" cpui-scale [min]="0" [max]="100" [step]="5" [(value)]="level" />
        </label>
        <cpui-progress-bar aria-label="Upload" [fraction]="level() / 100" showText />
        <cpui-progress-bar aria-label="Loading" indeterminate />
        <div class="demo-row">
          <cpui-progress-bar class="demo-grow" aria-label="Pulsed" [pulseStep]="0.2" />
          <button cpui-button (click)="pulsed()?.pulse()">Pulse</button>
        </div>
        <cpui-progress-bar aria-label="Thin" osd [fraction]="level() / 100" />
        <cpui-level-bar aria-label="Battery" [value]="level() / 100" />
        <cpui-level-bar aria-label="Signal" mode="discrete" [min]="0" [max]="5" [value]="Math.round(level() / 20)" />
        <p class="dimmed">A <code>variant</code> colours the fill with a status: urgent (orange), critical (pink).</p>
        <cpui-progress-bar aria-label="Transfusion, urgent" variant="urgent" [fraction]="level() / 100" />
        <cpui-level-bar aria-label="Pain, critical" mode="discrete" [min]="0" [max]="10" [value]="9" variant="critical" />
        <div class="demo-row">
          <cpui-spinner [size]="16" />
          <cpui-spinner [size]="32" />
          <cpui-spinner [size]="64" aria-label="Loading results" />
        </div>
      </section>

      <section class="demo-section" aria-labelledby="fb-badges">
        <h2 class="title-4" id="fb-badges">Badges and indicators</h2>
        <div class="demo-row demo-wrap">
          <cpui-badge>Draft</cpui-badge>
          <cpui-badge variant="accent">New</cpui-badge>
          <cpui-badge variant="success">Signed</cpui-badge>
          <cpui-badge variant="warning">Pending</cpui-badge>
          <cpui-badge variant="urgent">Urgent</cpui-badge>
          <cpui-badge variant="critical">Critical</cpui-badge>
          <cpui-badge variant="success" iconName="circle-check-symbolic">Verified</cpui-badge>
          <cpui-badge variant="warning" iconName="task-due-symbolic">Due today</cpui-badge>
        </div>
        <cpui-boxed-list>
          <cpui-action-row title="Potassium, serum" subtitle="Resulted 09:42">
            <cpui-badge cpuiRowSuffix variant="critical">Critical</cpui-badge>
          </cpui-action-row>
          <cpui-action-row title="Lipid panel" subtitle="Resulted yesterday">
            <cpui-badge cpuiRowSuffix>Normal</cpui-badge>
          </cpui-action-row>
        </cpui-boxed-list>
        <div class="demo-row demo-wrap">
          <cpui-indicator-bin [badgeNumber]="inbox()" [max]="99" [needsAttention]="inbox() > 0">
            <button cpui-button><cpui-button-content iconName="inbox-symbolic" label="In basket" /></button>
          </cpui-indicator-bin>
          <cpui-indicator-bin needsAttention>
            <button cpui-button aria-label="Messages"><cpui-icon name="people-symbolic" /></button>
          </cpui-indicator-bin>
          <button cpui-button (click)="inbox.set(inbox() + 7)">Add 7</button>
          <button cpui-button flat (click)="inbox.set(0)">Clear</button>
        </div>
      </section>

      <section class="demo-section" aria-labelledby="fb-skeleton">
        <h2 class="title-4" id="fb-skeleton">Skeleton loader</h2>
        <p class="dimmed">Reload waits 2 s; placeholders appear only after 300 ms, so fast loads don't flash.</p>
        <div class="demo-row">
          <button cpui-button (click)="reload(2000)">Reload (2 s)</button>
          <button cpui-button (click)="reload(200)">Reload (200 ms)</button>
        </div>
        <cpui-boxed-list aria-label="Patient" [attr.aria-busy]="loadingPatient() ? 'true' : null">
          @if (loadingPatient()) {
            <cpui-action-row>
              <cpui-skeleton cpuiRowPrefix shape="circle" class="demo-avatar-skeleton" />
              <div cpuiRowPrefix class="demo-skeleton-text">
                <cpui-skeleton [width]="60" />
                <cpui-skeleton class="caption" [width]="40" />
              </div>
            </cpui-action-row>
          } @else {
            <cpui-action-row title="Rosa Alvarez" subtitle="MRN 100482 · 65 y">
              <cpui-avatar cpuiRowPrefix text="Rosa Alvarez" showInitials [size]="32" />
            </cpui-action-row>
          }
        </cpui-boxed-list>
        <div class="demo-columns">
          <div class="card demo-pad"><cpui-skeleton lines="3" [delay]="0" /></div>
          <div class="card demo-pad title-2"><cpui-skeleton lines="2" [delay]="0" /></div>
          <div class="card demo-pad"><cpui-skeleton shape="rect" class="demo-rect" [delay]="0" /></div>
        </div>
      </section>

      <section class="demo-section" aria-labelledby="fb-status">
        <h2 class="title-4" id="fb-status">Status pages</h2>
        <div class="demo-columns">
          <div class="demo-stage"><cpui-status-page compact iconName="edit-find-symbolic" title="No Results" description="Try a different search" /></div>
          <div class="demo-stage"><cpui-status-page compact spinner title="Loading Chart" /></div>
          <div class="demo-stage">
            <cpui-status-page compact title="No Pending Orders" description="With an image instead of an icon">
              <svg cpuiStatusPageImage viewBox="0 0 128 128" aria-hidden="true">
                <rect x="28" y="16" width="72" height="100" rx="10" fill="none" stroke="currentColor" stroke-width="6" />
                <rect x="46" y="8" width="36" height="18" rx="6" fill="currentColor" />
                <path d="M44 66 l14 14 l28 -30" fill="none" stroke="currentColor" stroke-width="8"
                      stroke-linecap="round" stroke-linejoin="round" />
              </svg>
            </cpui-status-page>
          </div>
        </div>
      </section>

      <section class="demo-section" aria-labelledby="fb-sheet">
        <h2 class="title-4" id="fb-sheet">Bottom sheet</h2>
        <cpui-bottom-sheet class="demo-stage demo-sheet" aria-label="Now playing" showDragHandle [(open)]="sheetOpen">
          <cpui-status-page iconName="pill-symbolic" title="Medication round" description="Click the bar to open the sheet" compact />
          <div cpuiBottomSheetBar class="demo-pad">3 doses due</div>
          <div cpuiBottomSheetSheet class="demo-pad">
            <cpui-boxed-list>
              <cpui-switch-row title="Paracetamol 1 g" subtitle="08:00" />
              <cpui-switch-row title="Enoxaparin 40 mg" subtitle="08:00" />
              <cpui-switch-row title="Metformin 500 mg" subtitle="08:00" />
            </cpui-boxed-list>
          </div>
        </cpui-bottom-sheet>
      </section>
    </div>

    <cpui-alert-dialog heading="Discharge Patient?" body="The bed is released and the care team notified."
                      [responses]="dischargeResponses" defaultResponse="discharge" closeResponse="cancel"
                      [(open)]="alertOpen" (response)="lastResult.set($event)">
      <ng-template cpuiAlertExtraChild>
        <cpui-boxed-list>
          <cpui-switch-row title="Notify family doctor" [active]="true" />
          <cpui-switch-row title="Print discharge letter" />
        </cpui-boxed-list>
      </ng-template>
    </cpui-alert-dialog>

    <cpui-dialog title="Edit Allergy" [(open)]="templateOpen" [contentWidth]="420" [presentation]="pres()">
      <ng-template cpuiDialogContent>
        <cpui-toolbar-view>
          <cpui-header-bar cpuiTopBar />
          <div class="demo-dialog-body">
            <cpui-boxed-list>
              <cpui-entry-row title="Substance" text="Penicillin" />
              <cpui-switch-row title="Severe reaction" [active]="true" />
            </cpui-boxed-list>
            <div class="demo-dialog-actions">
              <button cpui-button cpuiDialogClose>Cancel</button>
              <button cpui-button variant="suggested" cpuiDialogDefault cpuiDialogClose="save">Save</button>
            </div>
          </div>
        </cpui-toolbar-view>
      </ng-template>
    </cpui-dialog>

    <cpui-dialog title="Order Details" [(open)]="guardedOpen" [canClose]="!unsaved()" [presentation]="pres()">
      <ng-template cpuiDialogContent>
        <cpui-toolbar-view>
          <cpui-header-bar cpuiTopBar />
          <div class="demo-dialog-body">
            <cpui-boxed-list>
              <cpui-switch-row title="Unsaved changes" subtitle="While on, Escape and × are refused" [(active)]="unsaved" />
            </cpui-boxed-list>
            <div class="demo-dialog-actions">
              <button cpui-button cpuiDialogClose [disabled]="unsaved()">Close</button>
            </div>
          </div>
        </cpui-toolbar-view>
      </ng-template>
    </cpui-dialog>
  `,
  styles: `
    .demo-pad { padding: 12px; }
    .demo-pop { display: grid; gap: 6px; padding: 6px; max-inline-size: 260px; }
    .demo-sheet { block-size: 360px; }
    .demo-wrap { flex-wrap: wrap; }
    .demo-grow { flex: 1 1 auto; }
    .demo-avatar-skeleton { inline-size: 32px; block-size: 32px; }
    .demo-skeleton-text { display: grid; gap: 4px; inline-size: 12rem; }
    .demo-rect { block-size: 64px; }
  `,
})
export class FeedbackPage {
  private readonly toasts = inject(CpuiToastService);
  private readonly dialogs = inject(CpuiDialogService);
  private readonly alerts = inject(CpuiAlertDialogService);
  private readonly destroyRef = inject(DestroyRef);
  protected readonly Math = Math;

  protected readonly banner = signal(true);
  protected readonly presentation = signal<string | null>('auto');
  protected readonly templateOpen = signal(false);
  protected readonly guardedOpen = signal(false);
  protected readonly unsaved = signal(true);
  protected readonly sheetOpen = signal(false);
  protected readonly level = signal(60);
  protected readonly lastResult = signal('–');
  protected readonly alertOpen = signal(false);
  protected readonly pulsed = viewChild(CpuiProgressBar);
  protected readonly inbox = signal(12);
  protected readonly loadingPatient = signal(false);
  private reloadTimer: ReturnType<typeof setTimeout> | undefined;

  constructor() {
    this.destroyRef.onDestroy(() => clearTimeout(this.reloadTimer));
  }

  /** Shows the skeleton for `ms`, then the content. */
  protected reload(ms: number): void {
    clearTimeout(this.reloadTimer);
    this.loadingPatient.set(true);
    this.reloadTimer = setTimeout(() => this.loadingPatient.set(false), ms);
  }
  protected readonly dischargeResponses: readonly AlertResponse[] = [
    { id: 'cancel', label: 'Cancel' },
    { id: 'discharge', label: 'Discharge', appearance: 'suggested' },
  ];

  protected pres(): DialogPresentation {
    return (this.presentation() ?? 'auto') as DialogPresentation;
  }

  protected toast(title: string, timeout?: number): void {
    this.toasts.add({ title, timeout });
  }

  /** A toast built as an object and handed to the service (or to an overlay's `add()`). */
  protected toastObject(): void {
    const toast = new CpuiToast({ title: 'Allergy recorded', buttonLabel: 'Undo', timeout: 8 });
    toast.buttonClicked.subscribe(() => this.lastResult.set('toast Undo'));
    this.toasts.add(toast);
  }

  protected undoToast(): void {
    this.toasts.add({ title: 'Medication discontinued', buttonLabel: 'Undo' });
  }

  protected queue(): void {
    for (const n of [1, 2, 3]) this.toast(`Queued toast ${n}`, 3);
  }

  protected readonly variants: readonly { variant: ToastVariant; label: string; title: string }[] = [
    { variant: 'success', label: 'Success', title: 'Order signed and sent to pharmacy' },
    { variant: 'warning', label: 'Warning', title: 'Dose is above the usual range' },
    { variant: 'error', label: 'Error', title: 'Order could not be saved' },
    { variant: 'urgent', label: 'Urgent', title: 'Lab result needs review within 1 hour' },
    { variant: 'critical', label: 'Critical', title: 'Critical result: potassium 6.8 mmol/L' },
  ];
  protected readonly bannerVariants: readonly BannerVariant[] = ['default', 'success', 'warning', 'error', 'urgent', 'critical'];
  protected readonly bannerVariant = signal<BannerVariant>('default');
  protected readonly bannerTitles: Record<BannerVariant, string> = {
    default: 'Results for this patient were updated while you were away',
    success: 'All results for this encounter are signed',
    warning: 'This chart is open in another session',
    error: 'Connection lost; changes are saved locally',
    urgent: 'Sepsis screen positive: reassess within 1 hour',
    critical: 'Critical result: potassium 6.8 mmol/L',
  };

  protected variantToast(variant: ToastVariant, title: string): void {
    const urgent = variant === 'urgent' || variant === 'critical';
    this.toasts.add({ title, variant, priority: urgent ? 'high' : 'normal', buttonLabel: urgent ? 'View' : undefined, timeout: urgent ? 0 : 5 });
  }

  protected showBanner(variant: BannerVariant): void {
    this.bannerVariant.set(variant);
    this.banner.set(true);
  }

  protected urgent(): void {
    this.toasts.add({ title: 'Critical result: potassium 6.8 mmol/L', priority: 'high', variant: 'critical', buttonLabel: 'View' });
  }

  protected refreshed(): void {
    this.banner.set(false);
  }

  protected serviceDialog(): void {
    const ref = this.dialogs.open<string, { substance: string }>(AllergyDialog, {
      title: 'Add Allergy',
      contentWidth: 420,
      presentation: this.pres(),
      data: { substance: 'Latex' },
    });
    ref.closed.subscribe((result) => {
      this.lastResult.set(result ?? 'cancelled');
    });
  }

  protected async alert(): Promise<void> {
    const response = await this.alerts.choose({
      heading: 'Discontinue Medication?',
      body: 'Enoxaparin 40 mg will be stopped and the pharmacy notified.',
      responses: [
        { id: 'cancel', label: 'Cancel' },
        { id: 'discontinue', label: 'Discontinue', appearance: 'destructive' },
      ],
      defaultResponse: 'cancel',
      closeResponse: 'cancel',
    });
    this.lastResult.set(response);
  }

  protected async alertWithExtra(): Promise<void> {
    const ref: CpuiAlertDialogRef = this.alerts.open({
      heading: 'Sign Order?',
      body: 'Signing unlocks in 3 seconds (responses change while the dialog is open).',
      responses: [
        { id: 'cancel', label: 'Cancel' },
        { id: 'sign', label: 'Wait…', appearance: 'suggested', enabled: false },
      ],
      defaultResponse: 'cancel',
      closeResponse: 'cancel',
    });
    const timer = setTimeout(() => {
      ref.setResponseEnabled('sign', true);
      ref.setResponseLabel('sign', 'Sign');
    }, 3000);
    this.destroyRef.onDestroy(() => clearTimeout(timer));
    ref.closed.subscribe((response) => {
      clearTimeout(timer);
      this.lastResult.set(String(response));
    });
  }
}
