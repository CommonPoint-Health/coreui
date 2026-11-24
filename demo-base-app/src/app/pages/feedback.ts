// SPDX-License-Identifier: LGPL-3.0-or-later
import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { AdwBanner } from 'adwaita-clinical/banner';
import { AdwBottomSheet, AdwBottomSheetBar, AdwBottomSheetSheet } from 'adwaita-clinical/bottom-sheet';
import { AdwButton } from 'adwaita-clinical/button';
import {
  ADW_DIALOG_DATA,
  AdwAlertDialogService,
  AdwDialog,
  AdwDialogClose,
  AdwDialogContent,
  AdwDialogDefault,
  AdwDialogRef,
  AdwDialogService,
  type DialogPresentation,
} from 'adwaita-clinical/dialog';
import { AdwHeaderBar } from 'adwaita-clinical/header-bar';
import { AdwLevelBar } from 'adwaita-clinical/level-bar';
import { AdwBoxedList, AdwEntryRow, AdwSwitchRow } from 'adwaita-clinical/list';
import { AdwPopover, AdwPopoverTrigger } from 'adwaita-clinical/popover';
import { AdwProgressBar } from 'adwaita-clinical/progress-bar';
import { AdwScale } from 'adwaita-clinical/scale';
import { AdwSpinner } from 'adwaita-clinical/spinner';
import { AdwStatusPage } from 'adwaita-clinical/status-page';
import { AdwToastService } from 'adwaita-clinical/toast';
import { AdwToggle, AdwToggleGroup } from 'adwaita-clinical/toggle-group';
import { AdwToolbarView, AdwTopBar } from 'adwaita-clinical/toolbar-view';
import { AdwTooltip } from 'adwaita-clinical/tooltip';
import { EventLog } from '../shared/event-log';

/** Content of a dialog opened through AdwDialogService: it injects its ref and data. */
@Component({
  selector: 'demo-allergy-dialog',
  imports: [AdwBoxedList, AdwButton, AdwDialogClose, AdwDialogDefault, AdwEntryRow, AdwHeaderBar, AdwSwitchRow, AdwToolbarView, AdwTopBar],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <adw-toolbar-view>
      <adw-header-bar adwTopBar />
      <div class="demo-dialog-body">
        <adw-boxed-list>
          <adw-entry-row title="Substance" [(text)]="substance" />
          <adw-switch-row title="Severe reaction" [(active)]="severe" />
        </adw-boxed-list>
        <div class="demo-dialog-actions">
          <button adw-button adwDialogClose>Cancel</button>
          <button adw-button variant="suggested" adwDialogDefault (click)="save()">Save</button>
        </div>
      </div>
    </adw-toolbar-view>
  `,
})
export class AllergyDialog {
  private readonly ref = inject<AdwDialogRef<string>>(AdwDialogRef);
  protected readonly substance = signal(inject<{ substance: string }>(ADW_DIALOG_DATA).substance);
  protected readonly severe = signal(false);

  protected save(): void {
    this.ref.close(`${this.substance()}${this.severe() ? ' (severe)' : ''}`);
  }
}

@Component({
  selector: 'demo-feedback-page',
  imports: [
    AdwBanner,
    AdwBottomSheet,
    AdwBottomSheetBar,
    AdwBottomSheetSheet,
    AdwBoxedList,
    AdwButton,
    AdwDialog,
    AdwDialogClose,
    AdwDialogContent,
    AdwDialogDefault,
    AdwEntryRow,
    AdwHeaderBar,
    AdwLevelBar,
    AdwPopover,
    AdwPopoverTrigger,
    AdwProgressBar,
    AdwScale,
    AdwSpinner,
    AdwStatusPage,
    AdwSwitchRow,
    AdwToggle,
    AdwToggleGroup,
    AdwToolbarView,
    AdwTooltip,
    AdwTopBar,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <adw-banner title="Results for this patient were updated while you were away" buttonLabel="Refresh"
                buttonStyle="suggested" [revealed]="banner()" (buttonClicked)="refreshed()" />
    <div class="demo-page">
      <section class="demo-section" aria-labelledby="fb-toast">
        <h2 class="title-4" id="fb-toast">Toasts and banner</h2>
        <p class="dimmed">Toasts queue one at a time; high priority jumps the queue. Each is announced to screen readers.</p>
        <div class="demo-row">
          <button adw-button (click)="toast('Order signed')">Simple Toast</button>
          <button adw-button (click)="undoToast()">Toast with Undo</button>
          <button adw-button (click)="toast('Saved draft', 0)">Toast Until Dismissed</button>
          <button adw-button (click)="queue()">Queue Three</button>
          <button adw-button variant="destructive" (click)="urgent()">High Priority</button>
          <button adw-button (click)="banner.set(!banner())">{{ banner() ? 'Hide' : 'Show' }} Banner</button>
        </div>
      </section>

      <section class="demo-section" aria-labelledby="fb-dialogs">
        <h2 class="title-4" id="fb-dialogs">Dialogs</h2>
        <div class="demo-row">
          <span id="fb-pres">Presentation</span>
          <adw-toggle-group aria-labelledby="fb-pres" [(active)]="presentation">
            <button adw-toggle name="auto">Auto</button>
            <button adw-toggle name="floating">Floating</button>
            <button adw-toggle name="bottom-sheet">Bottom sheet</button>
          </adw-toggle-group>
        </div>
        <div class="demo-row">
          <button adw-button (click)="templateOpen.set(true)">Template Dialog</button>
          <button adw-button (click)="serviceDialog()">Service Dialog</button>
          <button adw-button (click)="guardedOpen.set(true)">Dialog That Can Refuse to Close</button>
          <button adw-button variant="destructive" (click)="alert()">Alert Dialog</button>
          <button adw-button (click)="alertWithExtra()">Alert with Live Responses</button>
        </div>
        <p class="dimmed">Last result: {{ lastResult() }}</p>
      </section>

      <section class="demo-section" aria-labelledby="fb-popover">
        <h2 class="title-4" id="fb-popover">Popovers and tooltips</h2>
        <div class="demo-row">
          <button adw-button [adwPopoverTrigger]="info">Popover</button>
          <button adw-button [adwPopoverTrigger]="above">Popover Above</button>
          <button adw-button adwTooltip="A tooltip below">Tooltip</button>
          <button adw-button adwTooltip="Shown above" adwTooltipPosition="above">Tooltip Above</button>
        </div>
        <adw-popover #info aria-label="Allergy details" (closed)="log.log('Feedback', 'popover closed')">
          <div class="demo-pop">
            <span class="heading">Penicillin</span>
            <span>Rash, 2019. Confirmed by allergist.</span>
            <button adw-button (click)="info.open.set(false)">Close</button>
          </div>
        </adw-popover>
        <adw-popover #above aria-label="Above" position="above">
          <div class="demo-pop">Opens above when there is room.</div>
        </adw-popover>
      </section>

      <section class="demo-section" aria-labelledby="fb-progress">
        <h2 class="title-4" id="fb-progress">Progress, levels and spinners</h2>
        <label class="demo-field">
          <span>Value: {{ level() }}%</span>
          <input type="range" adw-scale [min]="0" [max]="100" [step]="5" [(value)]="level" />
        </label>
        <adw-progress-bar aria-label="Upload" [fraction]="level() / 100" showText />
        <adw-progress-bar aria-label="Loading" indeterminate />
        <adw-progress-bar aria-label="Thin" osd [fraction]="level() / 100" />
        <adw-level-bar aria-label="Battery" [value]="level() / 100" />
        <adw-level-bar aria-label="Signal" mode="discrete" [min]="0" [max]="5" [value]="Math.round(level() / 20)" />
        <div class="demo-row">
          <adw-spinner [size]="16" />
          <adw-spinner [size]="32" />
          <adw-spinner [size]="64" label="Loading results" />
        </div>
      </section>

      <section class="demo-section" aria-labelledby="fb-status">
        <h2 class="title-4" id="fb-status">Status pages</h2>
        <div class="demo-columns">
          <div class="demo-stage"><adw-status-page compact iconName="edit-find-symbolic" title="No Results" description="Try a different search" /></div>
          <div class="demo-stage"><adw-status-page compact spinner title="Loading Chart" /></div>
        </div>
      </section>

      <section class="demo-section" aria-labelledby="fb-sheet">
        <h2 class="title-4" id="fb-sheet">Bottom sheet</h2>
        <adw-bottom-sheet class="demo-stage demo-sheet" label="Now playing" showDragHandle [(open)]="sheetOpen"
                          (openChange)="log.log('Feedback', 'bottom sheet open', $event)">
          <adw-status-page iconName="pill-symbolic" title="Medication round" description="Click the bar to open the sheet" compact />
          <div adwBottomSheetBar class="demo-pad">3 doses due</div>
          <div adwBottomSheetSheet class="demo-pad">
            <adw-boxed-list>
              <adw-switch-row title="Paracetamol 1 g" subtitle="08:00" />
              <adw-switch-row title="Enoxaparin 40 mg" subtitle="08:00" />
              <adw-switch-row title="Metformin 500 mg" subtitle="08:00" />
            </adw-boxed-list>
          </div>
        </adw-bottom-sheet>
      </section>
    </div>

    <adw-dialog title="Edit Allergy" [(open)]="templateOpen" [contentWidth]="420" [presentation]="pres()"
                (closed)="log.log('Feedback', 'template dialog closed', $event)">
      <ng-template adwDialogContent>
        <adw-toolbar-view>
          <adw-header-bar adwTopBar />
          <div class="demo-dialog-body">
            <adw-boxed-list>
              <adw-entry-row title="Substance" text="Penicillin" />
              <adw-switch-row title="Severe reaction" [active]="true" />
            </adw-boxed-list>
            <div class="demo-dialog-actions">
              <button adw-button adwDialogClose>Cancel</button>
              <button adw-button variant="suggested" adwDialogDefault adwDialogClose="save">Save</button>
            </div>
          </div>
        </adw-toolbar-view>
      </ng-template>
    </adw-dialog>

    <adw-dialog title="Order Details" [(open)]="guardedOpen" [canClose]="!unsaved()" [presentation]="pres()"
                (closeAttempt)="log.log('Feedback', 'close attempt refused')">
      <ng-template adwDialogContent>
        <adw-toolbar-view>
          <adw-header-bar adwTopBar />
          <div class="demo-dialog-body">
            <adw-boxed-list>
              <adw-switch-row title="Unsaved changes" subtitle="While on, Escape and × are refused" [(active)]="unsaved" />
            </adw-boxed-list>
            <div class="demo-dialog-actions">
              <button adw-button adwDialogClose [disabled]="unsaved()">Close</button>
            </div>
          </div>
        </adw-toolbar-view>
      </ng-template>
    </adw-dialog>
  `,
  styles: `
    .demo-pad { padding: 12px; }
    .demo-pop { display: grid; gap: 6px; padding: 6px; max-inline-size: 260px; }
    .demo-sheet { block-size: 360px; }
  `,
})
export class FeedbackPage {
  protected readonly log = inject(EventLog);
  private readonly toasts = inject(AdwToastService);
  private readonly dialogs = inject(AdwDialogService);
  private readonly alerts = inject(AdwAlertDialogService);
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

  protected pres(): DialogPresentation {
    return (this.presentation() ?? 'auto') as DialogPresentation;
  }

  protected toast(title: string, timeout?: number): void {
    const t = this.toasts.add({ title, timeout });
    t.dismissed.subscribe(() => this.log.log('Feedback', 'toast dismissed', title));
  }

  protected undoToast(): void {
    const t = this.toasts.add({ title: 'Medication discontinued', buttonLabel: 'Undo' });
    t.buttonClicked.subscribe(() => this.log.log('Feedback', 'toast Undo clicked'));
  }

  protected queue(): void {
    for (const n of [1, 2, 3]) this.toast(`Queued toast ${n}`, 3);
  }

  protected urgent(): void {
    this.toasts.add({ title: 'Critical result: potassium 6.8 mmol/L', priority: 'high', buttonLabel: 'View' });
  }

  protected refreshed(): void {
    this.banner.set(false);
    this.log.log('Feedback', 'banner button clicked');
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
      this.log.log('Feedback', 'service dialog result', result ?? null);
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
    this.log.log('Feedback', 'alert response', response);
  }

  protected async alertWithExtra(): Promise<void> {
    const ref = this.alerts.open({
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
      this.log.log('Feedback', 'live alert response', response);
    });
  }
}
