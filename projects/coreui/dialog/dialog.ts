// SPDX-License-Identifier: LGPL-3.0-or-later
// Behaviour modelled on libadwaita src/adw-dialog.c (LGPL-2.1-or-later), used under LGPL-3.0-or-later.
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  Directive,
  ElementRef,
  Injectable,
  InjectionToken,
  Injector,
  TemplateRef,
  Type,
  ViewEncapsulation,
  booleanAttribute,
  computed,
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
import { Dialog, DialogConfig, DialogRef } from '@angular/cdk/dialog';
import { Overlay } from '@angular/cdk/overlay';
import { CPUI_HEADER_BAR_CONTEXT, type CpuiHeaderBarContext } from 'commonpoint-health-coreui/header-bar';
import {
  CPUI_BREAKPOINT_HOST,
  type CpuiBreakpoint,
  __SizeBreakpointHost as SizeBreakpointHost,
  __uniqueId as uniqueId,
  __optionalNumber,
  __twoWay,
} from 'commonpoint-health-coreui';
import { Observable, Subject } from 'rxjs';
import { CpuiDialogContainer, type CpuiDialogConfig, type DialogPresentation } from './dialog-container';
import { hasModifierKey } from '@angular/cdk/keycodes';

/** Options for CpuiDialogService.open (CpuiDialog's properties). */
export interface CpuiDialogOpenOptions<D = unknown> {
  /** Names the dialog (CpuiDialog:title). Or give `ariaLabelledBy`. */
  title?: string;
  ariaLabelledBy?: string;
  ariaDescribedBy?: string;
  /** Preferred width / height in px (CpuiDialog:content-width / content-height); otherwise the content's size. */
  contentWidth?: number;
  contentHeight?: number;
  /** Escape and a click on the dimming close it (CpuiDialog:can-close). Otherwise they emit `closeAttempt`. */
  canClose?: boolean;
  /**
   * Keep following the content's size (CpuiDialog:follows-content-size): the dialog
   * grows and shrinks as its content does, and `contentWidth` / `contentHeight`
   * are ignored. Otherwise (default) a floating dialog keeps the size it opened
   * with: its width stays and its height only grows (adw-dialog.c measures the
   * content once, when it is presented).
   */
  followsContentSize?: boolean;
  /** auto: floating, or a bottom sheet in narrow or short windows (CpuiDialog:presentation-mode). */
  presentation?: DialogPresentation;
  /** A CSS selector for the element that gets focus (CpuiDialog:focus-widget); else the first focusable. */
  focus?: string;
  /** role, `alertdialog` for alerts. */
  role?: 'dialog' | 'alertdialog';
  /** Extra classes on the sheet: libadwaita's `.view` / `.osd` dialog styles. */
  sheetClass?: string | string[];
  /** Data for the content, injected as CPUI_DIALOG_DATA. */
  data?: D;
  injector?: Injector;
}

/** The data passed to `open()`, for the dialog's content. */
export const CPUI_DIALOG_DATA = new InjectionToken<unknown>('CPUI_DIALOG_DATA');

/**
 * An open dialog. Injected into the content component; returned by `open()`.
 */
export class CpuiDialogRef<R = unknown> {
  private readonly attempts = new Subject<void>();
  private readonly result = new Subject<R | undefined>();
  private cdk: DialogRef<R> | null = null;
  private readonly containerSig = signal<CpuiDialogContainer | null>(null);
  private get container(): CpuiDialogContainer | null {
    return this.containerSig();
  }
  private closingNow = false;
  private defaultButton: HTMLElement | null = null;

  /** Emitted when Escape or the dimming would close a dialog that cannot close (CpuiDialog::close-attempt). */
  readonly closeAttempt: Observable<void> = this.attempts.asObservable();
  /** Emits the result once the dialog has closed (CpuiDialog::closed), then completes. */
  readonly closed: Observable<R | undefined> = this.result.asObservable();

  /**
   * Whether Escape, the dimming, the close button and swipes close it
   * (CpuiDialog:can-close). Settable while it is open: `ref.canClose.set(false)`.
   */
  readonly canClose: WritableSignal<boolean>;
  /** Whether it follows its content's size (CpuiDialog:follows-content-size). Settable while it is open. */
  readonly followsContentSize: WritableSignal<boolean>;

  /** @internal The dialog's breakpoints (CpuiDialog's child breakpoint bin). */
  readonly __breakpoints: SizeBreakpointHost;
  /**
   * The breakpoint that applies (CpuiDialog:current-breakpoint): of the `cpuiBreakpoint`
   * directives in the dialog, the last one whose condition matches the dialog's size.
   */
  readonly currentBreakpoint: Signal<CpuiBreakpoint | null>;

  constructor(canClose = true, followsContentSize = false, breakpoints = new SizeBreakpointHost()) {
    this.canClose = signal(canClose);
    this.followsContentSize = signal(followsContentSize);
    this.__breakpoints = breakpoints;
    this.currentBreakpoint = breakpoints.currentBreakpoint;
  }

  /** Internal. */
  __attach(cdk: DialogRef<R>, container: CpuiDialogContainer): void {
    this.cdk = cdk;
    this.containerSig.set(container);
    cdk.closed.subscribe((r) => {
      this.result.next(r);
      this.result.complete();
      this.attempts.complete();
    });
    cdk.keydownEvents.subscribe((event) => {
      if (event.key === 'Enter') {
        this.activateDefault(event);
        return;
      }
      if (event.key !== 'Escape' || event.defaultPrevented || hasModifierKey(event)) return;
      event.preventDefault();
      this.tryClose();
    });
  }

  /** Internal: CpuiDialogDefault registers its button. */
  __setDefault(el: HTMLElement | null, previous?: HTMLElement): void {
    if (el === null && this.defaultButton !== previous) return;
    this.defaultButton = el;
  }

  /** adw-dialog.c activate_default: Enter in a text field clicks the enabled default button. */
  private activateDefault(event: KeyboardEvent): void {
    const button = this.defaultButton;
    const t = event.target;
    if (!button || event.defaultPrevented || event.isComposing) return;
    const field = t instanceof HTMLInputElement && !['checkbox', 'radio', 'button', 'submit', 'reset', 'range', 'color', 'file'].includes(t.type);
    if (!field || button.matches(':disabled, [aria-disabled="true"]')) return;
    event.preventDefault();
    button.click();
  }

  /** Internal: the close button the dialog gives its header bars. */
  readonly __closeButton = computed(() => this.containerSig()?.headerBarContext.endTitleButtons?.() ?? null);

  /** Whether it is a bottom sheet now (signal). */
  readonly isBottomSheet = computed(() => this.containerSig()?.bottomSheet() ?? false);
  /** The window is narrow (max-width 450px; adw-dialog.c `.narrow`). */
  readonly narrow = computed(() => this.containerSig()?.narrow() ?? false);
  /** The window is short (max-height 360px; adw-dialog.c `.short`). */
  readonly short = computed(() => this.containerSig()?.short() ?? false);

  /** Closes the dialog (adw_dialog_close: emits closeAttempt instead when it cannot close). */
  tryClose(): void {
    if (this.canClose()) this.close();
    else this.attempts.next();
  }

  /** Closes the dialog with `result`, even when it cannot close (adw_dialog_force_close). */
  close(result?: R): void {
    if (!this.cdk || this.closingNow) return;
    this.closingNow = true;
    const cdk = this.cdk;
    (this.container?.animateClose() ?? Promise.resolve()).then(() => cdk.close(result));
  }
}

/**
 * Opens dialogs (CpuiDialog presented over the app; APG Dialog, modal).
 *
 * ```ts
 * const ref = inject(CpuiDialogService).open(PreferencesDialog, { title: 'Preferences', contentWidth: 480 });
 * ref.closed.subscribe((result) => …);
 * ```
 *
 * The content component injects `CpuiDialogRef` (to close it) and
 * `CPUI_DIALOG_DATA`. Focus moves into the dialog and back when it closes;
 * the rest of the page is inert.
 */
@Injectable({ providedIn: 'root' })
export class CpuiDialogService {
  private readonly dialog = inject(Dialog);
  private readonly overlay = inject(Overlay);
  private readonly injector = inject(Injector);

  open<R = unknown, D = unknown, C = unknown>(
    content: Type<C> | TemplateRef<unknown>,
    options: CpuiDialogOpenOptions<D> = {},
  ): CpuiDialogRef<R> {
    return this.__openWith<R, D, C, CpuiDialogRef<R>>(new CpuiDialogRef<R>(options.canClose ?? true, options.followsContentSize ?? false), content, options);
  }

  /** Internal: opens with a given ref (the alert dialog's own ref type). */
  __openWith<R, D, C, T extends CpuiDialogRef<R>>(
    ref: T,
    content: Type<C> | TemplateRef<unknown>,
    options: CpuiDialogOpenOptions<D> = {},
  ): T {
    const config: CpuiDialogConfig = {
      container: CpuiDialogContainer,
      id: uniqueId('cpui-dialog', this.injector),
      role: options.role ?? 'dialog',
      ariaModal: true,
      ariaLabel: options.ariaLabelledBy ? null : (options.title ?? null),
      ariaLabelledBy: options.ariaLabelledBy ?? null,
      ariaDescribedBy: options.ariaDescribedBy ?? null,
      autoFocus: options.focus ?? 'first-tabbable',
      restoreFocus: true,
      // Escape and the dimming go through CpuiDialogRef (can-close, close-attempt, animation).
      disableClose: true,
      hasBackdrop: false,
      width: '100%',
      height: '100%',
      panelClass: 'cpui-dialog-pane',
      positionStrategy: this.overlay.position().global().top('0').left('0'),
      scrollStrategy: this.overlay.scrollStrategies.block(),
      data: options.data,
      injector: options.injector,
      providers: (_cdkRef, _config, container) => [
        { provide: CpuiDialogRef, useValue: ref },
        // cpuiBreakpoint in the content follows the dialog's size (adw_dialog_add_breakpoint).
        { provide: CPUI_BREAKPOINT_HOST, useValue: ref.__breakpoints },
        { provide: CPUI_DIALOG_DATA, useValue: options.data },
        // Header bars in the dialog show its title and a close button (adw-header-bar.c in an CpuiDialog).
        { provide: CPUI_HEADER_BAR_CONTEXT, useValue: (container as unknown as CpuiDialogContainer).headerBarContext },
      ],
      adw: {
        presentation: options.presentation ?? 'auto',
        contentWidth: options.contentWidth ?? null,
        contentHeight: options.contentHeight ?? null,
        sheetClass: typeof options.sheetClass === 'string' ? [options.sheetClass] : (options.sheetClass ?? []),
        dimmingClick: () => ref.tryClose(),
        title: options.title ?? '',
        closeClick: () => ref.tryClose(),
        canSwipeClose: () => ref.canClose(),
        followsContentSize: ref.followsContentSize,
        swipeClose: () => ref.tryClose(),
        breakpoints: ref.__breakpoints,
      },
    };
    const cdk = this.dialog.open<R, D, C>(content as Type<C>, config as DialogConfig<D, DialogRef<R, C>>);
    ref.__attach(cdk as unknown as DialogRef<R>, cdk.containerInstance as CpuiDialogContainer);
    return ref;
  }
}

/**
 * Lazy content for `cpui-dialog`: created each time the dialog opens.
 *
 * ```html
 * <cpui-dialog title="…" [(open)]="open"><ng-template cpuiDialogContent>…</ng-template></cpui-dialog>
 * ```
 */
@Directive({ selector: 'ng-template[cpuiDialogContent]' })
export class CpuiDialogContent {
  readonly template = inject(TemplateRef);
}

/**
 * A dialog declared in a template (CpuiDialog), shown while `open` is true.
 *
 * ```html
 * <button cpui-button (click)="editing.set(true)">Edit</button>
 * <cpui-dialog title="Edit allergy" [(open)]="editing" [contentWidth]="420">
 *   …
 *   <button cpui-button cpuiDialogClose>Cancel</button>
 *   <button cpui-button variant="suggested" cpuiDialogDefault (click)="save()">Save</button>
 * </cpui-dialog>
 * ```
 *
 * Breakpoints (adw_dialog_add_breakpoint): `cpuiBreakpoint` directives in a
 * dialog's content follow the dialog's own size, not the window's, as inside an
 * `cpui-breakpoint-bin`; only the last matching one applies (`currentBreakpoint`),
 * and none while the dialog is closed. The sheet carries `data-cpui-breakpoint`
 * for styles. As in libadwaita, a dialog with breakpoints has no minimum size:
 * give it `contentWidth` / `contentHeight`.
 *
 * ```html
 * <cpui-dialog title="Order" [contentWidth]="640" [contentHeight]="480" [(open)]="open">
 *   <order-form *cpuiBreakpoint="'max-width: 500px'; else wide" layout="stacked" />
 *   <ng-template #wide><order-form layout="columns" /></ng-template>
 * </cpui-dialog>
 * ```
 */
@Component({
  selector: 'cpui-dialog',
  exportAs: 'cpuiDialog',
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'cpui-dialog-declaration', style: 'display: none' },
  template: '<ng-template #content><ng-content /></ng-template>',
  // Content written inside cpui-dialog keeps this injector, not the open dialog's: give its header
  // bars the title and the open dialog's close button from here.
  providers: [
    { provide: CPUI_HEADER_BAR_CONTEXT, useFactory: () => inject(CpuiDialog).headerBarContext },
    // Breakpoints in the content follow the open dialog's size; they exist before it opens.
    { provide: CPUI_BREAKPOINT_HOST, useFactory: () => inject(CpuiDialog).breakpoints },
  ],
})
export class CpuiDialog {
  private readonly service = inject(CpuiDialogService);
  private readonly injector = inject(Injector);

  readonly open = input(false, { transform: booleanAttribute });
  readonly openChange = output<boolean>();
  /** Current `open`: follows the input; `set()` changes it from code and emits `openChange`. */
  readonly openState = __twoWay(this.open, this.openChange);
  readonly title = input<string | undefined>(undefined);
  readonly ariaLabelledby = input<string | undefined>(undefined, { alias: 'aria-labelledby' });
  readonly ariaDescribedby = input<string | undefined>(undefined, { alias: 'aria-describedby' });
  readonly contentWidth = input<number | undefined, unknown>(undefined, { transform: optionalNumber });
  readonly contentHeight = input<number | undefined, unknown>(undefined, { transform: optionalNumber });
  /** Escape, the dimming and the close button close it (CpuiDialog:can-close); may change while open. */
  readonly canClose = input(true, { transform: booleanAttribute });
  /** Follow the content's size (CpuiDialog:follows-content-size); may change while open. */
  readonly followsContentSize = input(false, { transform: booleanAttribute });
  readonly presentation = input<DialogPresentation>('auto');
  readonly focus = input<string | undefined>(undefined);
  readonly sheetClass = input<string | string[] | undefined>(undefined);
  /** Escape or the dimming were used while `canClose` is false. */
  readonly closeAttempt = output<void>();
  /** The dialog closed (with the result given to `cpuiDialogClose`, if any). */
  readonly closed = output<unknown>();

  private readonly content = viewChild.required<TemplateRef<unknown>>('content');
  private readonly lazy = contentChild(CpuiDialogContent);
  private ref: CpuiDialogRef | null = null;
  private readonly openRef = signal<CpuiDialogRef | null>(null);
  private defaultButton: HTMLElement | null = null;

  /** @internal What header bars in the content get: the title and the close button. */
  readonly headerBarContext: CpuiHeaderBarContext = {
    title: computed(() => this.title() ?? ''),
    endTitleButtons: computed(() => this.openRef()?.__closeButton() ?? null),
  };

  /** @internal The breakpoints of the content (CpuiDialog's child breakpoint bin), shared by every opening. */
  readonly breakpoints = new SizeBreakpointHost();
  /**
   * The breakpoint that applies (CpuiDialog:current-breakpoint): of the `cpuiBreakpoint`
   * directives in the content, the last one whose condition matches the dialog's size.
   * None while it is closed.
   */
  readonly currentBreakpoint: Signal<CpuiBreakpoint | null> = this.breakpoints.currentBreakpoint;

  /** The open dialog, if any. */
  get dialogRef(): CpuiDialogRef | null {
    return this.ref;
  }

  /** Internal: a default button among the (projected) content. */
  __setDefault(el: HTMLElement | null, previous?: HTMLElement): void {
    if (el === null && this.defaultButton !== previous) return;
    this.defaultButton = el;
    this.ref?.__setDefault(el, previous);
  }

  private destroyed = false;

  constructor() {
    effect(() => {
      const open = this.openState();
      untracked(() => (open ? this.show() : this.ref?.close()));
    });
    effect(() => {
      const canClose = this.canClose();
      const follows = this.followsContentSize();
      const ref = this.openRef();
      ref?.canClose.set(canClose);
      ref?.followsContentSize.set(follows);
    });
    inject(DestroyRef).onDestroy(() => {
      this.destroyed = true;
      this.ref?.close();
    });
  }

  private show(): void {
    if (this.ref) return;
    const ref = new CpuiDialogRef(this.canClose(), this.followsContentSize(), this.breakpoints);
    this.service.__openWith(ref, this.lazy()?.template ?? this.content(), {
      title: this.title(),
      ariaLabelledBy: this.ariaLabelledby(),
      ariaDescribedBy: this.ariaDescribedby(),
      contentWidth: this.contentWidth(),
      contentHeight: this.contentHeight(),
      presentation: this.presentation(),
      focus: this.focus(),
      sheetClass: this.sheetClass(),
      injector: this.injector,
    });
    this.ref = ref;
    this.openRef.set(ref);
    if (this.defaultButton) ref.__setDefault(this.defaultButton);
    ref.closeAttempt.subscribe(() => this.closeAttempt.emit());
    ref.closed.subscribe((result) => {
      this.ref = null;
      this.openRef.set(null);
      // Closed because this component was destroyed: its outputs (and `open`) can no longer emit (NG0953).
      if (this.destroyed) return;
      this.openState.set(false);
      this.closed.emit(result);
    });
  }
}

function optionalNumber(value: unknown): number | undefined {
  return __optionalNumber(value) ?? undefined;
}

/**
 * Closes the dialog it is in, with an optional result (`[cpuiDialogClose]="'save'"`).
 */
@Directive({
  selector: '[cpuiDialogClose]',
  host: { '(click)': 'close()' },
})
export class CpuiDialogClose {
  // Content projected into `cpui-dialog` keeps its own injector: find the dialog element then.
  private readonly ref = inject(CpuiDialogRef, { optional: true });
  private readonly dialog = inject(CpuiDialog, { optional: true });
  readonly result = input<unknown>(undefined, { alias: 'cpuiDialogClose' });

  protected close(): void {
    (this.ref ?? this.dialog?.dialogRef)?.close(this.result());
  }
}

/**
 * The dialog's default button (CpuiDialog:default-widget): Enter in a
 * single-line text field of the dialog clicks it, if it is enabled.
 */
@Directive({
  selector: '[cpuiDialogDefault]',
  host: { class: 'default' },
})
export class CpuiDialogDefault {
  constructor() {
    const el = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    const owner = inject(CpuiDialogRef, { optional: true }) ?? inject(CpuiDialog, { optional: true });
    owner?.__setDefault(el);
    inject(DestroyRef).onDestroy(() => owner?.__setDefault(null, el));
  }
}
