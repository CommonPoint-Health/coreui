// SPDX-License-Identifier: LGPL-3.0-or-later
// Behaviour modelled on libadwaita src/adw-alert-dialog.c (LGPL-2.1-or-later), used under LGPL-3.0-or-later.
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  Directive,
  ElementRef,
  Injectable,
  Injector,
  TemplateRef,
  ViewEncapsulation,
  afterRenderEffect,
  booleanAttribute,
  contentChild,
  effect,
  inject,
  input,
  output,
  signal,
  untracked,
  viewChild,
  type Signal,
  type WritableSignal,
} from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { CpuiButton } from 'commonpoint-health-coreui/button';
import { __uniqueId as uniqueId, __twoWay } from 'commonpoint-health-coreui';
import { __observeResize, __rootFontSize } from 'commonpoint-health-coreui';
import { CPUI_DIALOG_DATA, CpuiDialogRef, CpuiDialogService } from './dialog';

/** How a response button looks (CpuiResponseAppearance). */
export type ResponseAppearance = 'default' | 'suggested' | 'destructive';

/** A response of an alert dialog (adw_alert_dialog_add_response). */
export interface AlertResponse {
  id: string;
  label: string;
  appearance?: ResponseAppearance;
  /**
   * Disabled responses cannot be chosen (adw_alert_dialog_set_response_enabled).
   * Change it while open with `CpuiAlertDialogRef.setResponseEnabled()`.
   */
  enabled?: boolean;
}

/**
 * An open alert dialog (returned by `CpuiAlertDialogService.open()`): an
 * CpuiDialogRef whose responses can change while it is shown
 * (adw_alert_dialog_set_response_label / _enabled / _appearance).
 *
 * ```ts
 * const ref = alerts.open({ heading: 'Sign order?', responses: [cancel, { id: 'sign', label: 'Sign', enabled: false }] });
 * ref.setResponseEnabled('sign', true);
 * ```
 */
export class CpuiAlertDialogRef extends CpuiDialogRef<string> {
  private readonly list: WritableSignal<readonly AlertResponse[]>;
  /** The responses as shown now. */
  readonly responses: Signal<readonly AlertResponse[]>;

  constructor(responses: readonly AlertResponse[]) {
    // adw-alert-dialog.ui: follows-content-size TRUE.
    super(true, true);
    this.list = signal(responses.map((r) => ({ ...r })));
    this.responses = this.list.asReadonly();
  }

  /** Replaces all responses (the `responses` input of `cpui-alert-dialog`). */
  setResponses(responses: readonly AlertResponse[]): void {
    this.list.set(responses.map((r) => ({ ...r })));
  }

  /** Whether a response with this id exists (adw_alert_dialog_has_response). */
  hasResponse(id: string): boolean {
    return this.list().some((r) => r.id === id);
  }

  /** The response's label (adw_alert_dialog_get_response_label). */
  getResponseLabel(id: string): string | undefined {
    return this.list().find((r) => r.id === id)?.label;
  }

  /** Changes the response's button label (adw_alert_dialog_set_response_label). */
  setResponseLabel(id: string, label: string): void {
    this.update(id, { label });
  }

  /** Whether the response can be chosen (adw_alert_dialog_get_response_enabled). */
  getResponseEnabled(id: string): boolean {
    return this.list().find((r) => r.id === id)?.enabled !== false;
  }

  /** Enables or disables the response's button (adw_alert_dialog_set_response_enabled). */
  setResponseEnabled(id: string, enabled: boolean): void {
    this.update(id, { enabled });
  }

  /** Changes how the response's button looks (adw_alert_dialog_set_response_appearance). */
  setResponseAppearance(id: string, appearance: ResponseAppearance): void {
    this.update(id, { appearance });
  }

  private update(id: string, change: Partial<AlertResponse>): void {
    if (!this.hasResponse(id)) {
      // g_return_if_fail (adw_alert_dialog_has_response (self, response))
      throw new Error(`CpuiAlertDialogRef: no response "${id}". Add it with setResponses() before changing it.`);
    }
    this.list.update((list) => list.map((r) => (r.id === id ? { ...r, ...change } : r)));
  }
}

/** What an alert dialog shows (CpuiAlertDialog's properties). */
export interface AlertDialogOptions {
  heading?: string;
  body?: string;
  responses: readonly AlertResponse[];
  /** Focused when it opens; Enter in a text field of the extra child chooses it (CpuiAlertDialog:default-response). */
  defaultResponse?: string;
  /** The result of Escape / the dimming (CpuiAlertDialog:close-response, default "close"). */
  closeResponse?: string;
  /** Lay responses side by side up to 600px before stacking them (CpuiAlertDialog:prefer-wide-layout). */
  preferWideLayout?: boolean;
  /** Extra content below the body (CpuiAlertDialog:extra-child). */
  extraChild?: TemplateRef<unknown>;
}

// adw-alert-dialog.c
const BUTTON_SPACING = 12;
const RESPONSE_HORZ_PADDING = 48;
const RESPONSE_HORZ_PADDING_SHORT = 36;
/** DIALOG_MAX_WIDE_WIDTH, 600sp, in rem (alert-dialog.scss). */
const MAX_WIDE_WIDTH_REM = 37.5;

/** The alert's contents inside the dialog sheet (GtkWindowHandle box). Internal. */
@Component({
  selector: 'cpui-alert-dialog-content',
  imports: [CpuiButton, NgTemplateOutlet],
  styleUrl: './alert-dialog.scss',
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'cpui-alert-dialog',
    '[class.wide]': 'options.preferWideLayout',
    '[class.short]': 'short()',
  },
  template: `
    <div class="message-area" [class.has-heading]="!!options.heading" [class.has-body]="!!options.body">
      @if (options.heading) {
        <h2 class="heading" [class.title-2]="!short()" [class.title-4]="short()" [id]="headingId">{{ options.heading }}</h2>
      }
      @if (options.body) {
        <p class="body" [id]="bodyId">{{ options.body }}</p>
      }
      @if (options.extraChild) {
        <div class="child"><ng-container [ngTemplateOutlet]="options.extraChild" /></div>
      }
    </div>
    <div #area class="response-area" [class.compact]="vertical()">
      @for (r of responses(); track r.id) {
        <button
          cpui-button
          [variant]="r.appearance ?? 'default'"
          [disabled]="r.enabled === false"
          [attr.data-cpui-response]="r.id"
          [class.default]="r.id === options.defaultResponse"
          (click)="respond(r.id)"
        >
          {{ r.label }}
        </button>
      }
    </div>
  `,
})
export class CpuiAlertDialogContent {
  protected readonly options = inject(CPUI_DIALOG_DATA) as AlertDialogOptions & { headingId: string; bodyId: string };
  private readonly ref = inject(CpuiDialogRef) as CpuiAlertDialogRef;
  private readonly destroyRef = inject(DestroyRef);
  protected readonly responses = this.ref.responses;
  private readonly el = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

  protected readonly headingId = this.options.headingId;
  protected readonly bodyId = this.options.bodyId;
  protected readonly short = this.ref.short;
  /** Responses stacked (`.compact`): they do not fit side by side (allocate_responses). */
  protected readonly vertical = signal(false);
  private readonly area = viewChild.required<ElementRef<HTMLElement>>('area');

  constructor() {
    // Measure the buttons' natural widths: side by side they share the width
    // equally, so they need n × the widest plus the spacing and padding.
    let observer: ResizeObserver | null | undefined;
    this.destroyRef.onDestroy(() => observer?.disconnect());
    afterRenderEffect(() => {
      this.short();
      this.responses(); // labels change the buttons' widths
      const area = this.area().nativeElement;
      const update = () => this.vertical.set(this.needsVertical(area));
      update();
      observer ??= __observeResize(this.el, update, this.destroyRef);
    });
  }

  protected respond(id: string): void {
    this.ref.close(id);
  }

  private needsVertical(area: HTMLElement): boolean {
    const buttons = [...area.querySelectorAll<HTMLElement>(':scope > button')];
    if (buttons.length < 2 || this.short()) return false;
    area.classList.add('measuring');
    // offsetWidth: layout sizes, not scaled by the opening animation.
    const widest = Math.max(...buttons.map((b) => b.offsetWidth));
    area.classList.remove('measuring');
    const padding = this.short() ? RESPONSE_HORZ_PADDING_SHORT : RESPONSE_HORZ_PADDING;
    const wide = Math.ceil(widest * buttons.length + BUTTON_SPACING * (buttons.length - 1) + padding);
    // measure_child: with prefer-wide-layout (or when short) the dialog grows up to
    // DIALOG_MAX_WIDE_WIDTH to keep the responses side by side, if they fit.
    this.el.style.minInlineSize = '';
    if (this.options.preferWideLayout || this.short()) {
      const rem = __rootFontSize(this.el.ownerDocument);
      // The room the dialog host leaves for the sheet (its content box).
      const host = this.el.closest<HTMLElement>('.cpui-dialog-host');
      const cs = host ? getComputedStyle(host) : null;
      const room = host && cs ? host.clientWidth - parseFloat(cs.paddingInlineStart) - parseFloat(cs.paddingInlineEnd) : Infinity;
      if (wide <= Math.min(MAX_WIDE_WIDTH_REM * rem, room)) {
        this.el.style.minInlineSize = `${wide}px`;
        return false;
      }
    }
    return wide > this.el.offsetWidth;
  }
}

/**
 * Asks the user to choose (CpuiAlertDialog; APG Alert Dialog).
 *
 * ```ts
 * const response = await inject(CpuiAlertDialogService).choose({
 *   heading: 'Discard changes?',
 *   body: 'The unsaved changes to this order will be lost.',
 *   responses: [{ id: 'cancel', label: 'Cancel' }, { id: 'discard', label: 'Discard', appearance: 'destructive' }],
 *   defaultResponse: 'cancel',
 *   closeResponse: 'cancel',
 * });
 * ```
 *
 * Role alertdialog, named by the heading and described by the body; the
 * default response has focus. Escape and the dimming give the close response.
 */
@Injectable({ providedIn: 'root' })
export class CpuiAlertDialogService {
  private readonly injector = inject(Injector);
  private readonly dialogs = inject(CpuiDialogService);

  /**
   * Opens the alert; `closed` gives the chosen response's id. The ref changes
   * responses while it is open (`setResponseEnabled`, `setResponseLabel`).
   */
  open(options: AlertDialogOptions, injector?: Injector): CpuiAlertDialogRef {
    const context = injector ?? this.injector;
    const headingId = uniqueId('cpui-alert-heading', context);
    const bodyId = uniqueId('cpui-alert-body', context);
    const data = { ...options, headingId, bodyId };
    const focus = options.defaultResponse
      ? `button[data-cpui-response="${CSS.escape(options.defaultResponse)}"]:not(:disabled)`
      : undefined;
    return this.dialogs.__openWith<string, unknown, CpuiAlertDialogContent, CpuiAlertDialogRef>(new CpuiAlertDialogRef(options.responses), CpuiAlertDialogContent, {
      role: 'alertdialog',
      ariaLabelledBy: options.heading ? data.headingId : undefined,
      title: options.heading ? undefined : (options.body ?? undefined),
      ariaDescribedBy: options.body ? data.bodyId : undefined,
      sheetClass: 'alert',
      focus,
      data,
      injector,
    });
  }

  /** Opens the alert and resolves with the chosen response (adw_alert_dialog_choose). */
  choose(options: AlertDialogOptions, injector?: Injector): Promise<string> {
    const ref = this.open(options, injector);
    return new Promise((resolve) => ref.closed.subscribe((r) => resolve(r ?? options.closeResponse ?? 'close')));
  }
}

/** The extra child of an `cpui-alert-dialog`, below the body (CpuiAlertDialog:extra-child). */
@Directive({ selector: 'ng-template[cpuiAlertExtraChild]' })
export class CpuiAlertExtraChild {
  readonly template = inject(TemplateRef);
}

/**
 * An alert dialog declared in a template, shown while `open` is true.
 *
 * ```html
 * <cpui-alert-dialog heading="Discard changes?" body="…" [responses]="responses"
 *                   defaultResponse="cancel" closeResponse="cancel" [(open)]="asking" (response)="onResponse($event)" />
 * ```
 *
 * An `ng-template cpuiAlertExtraChild` inside it is the extra child (below the body).
 */
@Component({
  selector: 'cpui-alert-dialog',
  exportAs: 'cpuiAlertDialog',
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: 'display: none' },
  template: '',
})
export class CpuiAlertDialog {
  private readonly service = inject(CpuiAlertDialogService);
  private readonly injector = inject(Injector);

  readonly open = input(false, { transform: booleanAttribute });
  readonly openChange = output<boolean>();
  /** Current `open`: follows the input; `set()` changes it from code and emits `openChange`. */
  readonly openState = __twoWay(this.open, this.openChange);
  readonly heading = input<string | undefined>(undefined);
  readonly body = input<string | undefined>(undefined);
  /** The responses; changes (labels, `enabled`) apply while it is open. */
  readonly responses = input<readonly AlertResponse[]>([]);
  readonly defaultResponse = input<string | undefined>(undefined);
  readonly closeResponse = input<string>('close');
  readonly preferWideLayout = input(false, { transform: booleanAttribute });
  /** The chosen response's id (CpuiAlertDialog::response). */
  readonly response = output<string>();

  private readonly child = contentChild(CpuiAlertExtraChild);
  private ref: CpuiAlertDialogRef | null = null;

  /** The open alert, if any. */
  get dialogRef(): CpuiAlertDialogRef | null {
    return this.ref;
  }

  private destroyed = false;

  constructor() {
    effect(() => {
      const open = this.openState();
      untracked(() => (open ? this.show() : this.ref?.close(this.closeResponse())));
    });
    effect(() => {
      const responses = this.responses();
      untracked(() => this.ref?.setResponses(responses));
    });
    inject(DestroyRef).onDestroy(() => {
      this.destroyed = true;
      this.ref?.close();
    });
  }

  private show(): void {
    if (this.ref) return;
    const ref = this.service.open(
      {
        heading: this.heading(),
        body: this.body(),
        responses: this.responses(),
        defaultResponse: this.defaultResponse(),
        closeResponse: this.closeResponse(),
        preferWideLayout: this.preferWideLayout(),
        extraChild: this.child()?.template,
      },
      this.injector,
    );
    this.ref = ref;
    ref.closed.subscribe((r) => {
      this.ref = null;
      // Closed because this component was destroyed: its outputs (and `open`) can no longer emit (NG0953).
      if (this.destroyed) return;
      this.openState.set(false);
      this.response.emit(r ?? this.closeResponse());
    });
  }
}
