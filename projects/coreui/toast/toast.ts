// SPDX-License-Identifier: LGPL-3.0-or-later
// Behaviour modelled on libadwaita src/adw-toast.c, src/adw-toast-overlay.c and src/adw-toast-widget.c
// (LGPL-2.1-or-later), used under LGPL-3.0-or-later.
import {
  ApplicationRef,
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  EnvironmentInjector,
  Injector,
  Injectable,
  TemplateRef,
  ViewEncapsulation,
  afterNextRender,
  computed,
  createComponent,
  inject,
  input,
  output,
  signal,
  viewChildren,
} from '@angular/core';
import { DOCUMENT, NgTemplateOutlet } from '@angular/common';
import { LiveAnnouncer } from '@angular/cdk/a11y';
import { Observable, Subject } from 'rxjs';
import { CpuiButton } from 'commonpoint-health-coreui/button';
import { CpuiIcon } from 'commonpoint-health-coreui/icon';
import { __STATUS_ICONS, __statusLabel } from 'commonpoint-health-coreui';

/** CpuiToastPriority: high toasts show at once, putting the current one back in the queue. */
export type ToastPriority = 'normal' | 'high';

/**
 * Not in libadwaita (decision 0068): how urgent the message is. `default` is
 * libadwaita's toast; the others fill it with the status colour and add an
 * icon. `urgent` and `critical` are the clinical levels above `warning`.
 */
export type ToastVariant = 'default' | 'success' | 'warning' | 'error' | 'urgent' | 'critical';


/** What a custom title template gets: the toast as `$implicit`. */
export interface ToastTitleContext {
  $implicit: CpuiToast;
}

export interface ToastOptions {
  /** The text (CpuiToast:title). Ignored when `customTitle` is set. */
  title?: string;
  /**
   * A template shown instead of the title (CpuiToast:custom-title), e.g. an
   * avatar and a name, or a link. Its text is what screen readers hear.
   *
   * ```html
   * <ng-template #signed let-toast>Signed by <strong>Dr. Ada Lovelace</strong></ng-template>
   * ```
   */
  customTitle?: TemplateRef<ToastTitleContext>;
  /** A button's label (CpuiToast:button-label). */
  buttonLabel?: string;
  /** Seconds before it hides; 0 = until dismissed (CpuiToast:timeout, default 5). */
  timeout?: number;
  priority?: ToastPriority;
  /**
   * Status colour and icon (decision 0068). Error, urgent and critical toasts
   * are announced assertively. Independent of `priority`, which only orders the queue.
   */
  variant?: ToastVariant;
}

const CLOSE = $localize`:@@cpui.toast.dismiss:Dismiss`;
const statusTitle = (status: string, title: string) => $localize`:@@cpui.toast.status-title:${status}:status:: ${title}:title:`;
const appeared = (title: string, button: string | undefined) =>
  title && button
    ? $localize`:@@cpui.toast.appeared-title-button:A toast appeared: ${title}:title:, has a button: ${button}:button:`
    : title
      ? $localize`:@@cpui.toast.appeared-title:A toast appeared: ${title}:title:`
      : button
        ? $localize`:@@cpui.toast.appeared-button:A toast appeared, has a button: ${button}:button:`
        : $localize`:@@cpui.toast.appeared:A toast appeared`;

/**
 * A toast (CpuiToast): a short message with an optional button, shown at the
 * bottom of a toast overlay. Create it with `CpuiToastService.add()` or
 * `new CpuiToast({...})` and `overlay.add(toast)`.
 */
export class CpuiToast {
  /** The title; empty while a custom title is set (adw_toast_get_title). */
  readonly title = signal('');
  /** The custom title template, shown instead of the title (CpuiToast:custom-title). */
  readonly customTitle = signal<TemplateRef<ToastTitleContext> | null>(null);
  readonly buttonLabel = signal<string | undefined>(undefined);
  readonly timeout: number;
  readonly priority: ToastPriority;
  readonly variant: ToastVariant;
  private readonly dismissedSubject = new Subject<void>();
  private readonly clickedSubject = new Subject<void>();
  /** Internal: the overlay showing or queueing it. */
  __overlay: CpuiToastOverlay | null = null;

  /** Emitted once it is dismissed: timeout, close button, Escape or `dismiss()` (CpuiToast::dismissed). */
  readonly dismissed: Observable<void> = this.dismissedSubject.asObservable();
  /** Emitted when its button is clicked (CpuiToast::button-clicked); the toast is dismissed too. */
  readonly buttonClicked: Observable<void> = this.clickedSubject.asObservable();

  constructor(options: ToastOptions) {
    // adw_toast_set_custom_title: setting a custom title unsets the title.
    this.customTitle.set(options.customTitle ?? null);
    this.title.set(options.customTitle ? '' : (options.title ?? ''));
    this.buttonLabel.set(options.buttonLabel);
    this.timeout = options.timeout ?? 5;
    this.priority = options.priority ?? 'normal';
    this.variant = options.variant ?? 'default';
  }

  /** Hides it, or takes it out of the queue (adw_toast_dismiss). */
  dismiss(): void {
    this.__overlay?.__dismissed(this);
    this.__overlay = null;
    this.dismissedSubject.next();
    this.dismissedSubject.complete();
    this.clickedSubject.complete();
  }

  /** Internal. */
  __click(): void {
    this.clickedSubject.next();
    this.dismiss();
  }
}

/** One toast on screen (CpuiToastWidget). Internal. */
@Component({
  selector: 'cpui-toast-widget',
  imports: [CpuiButton, CpuiIcon, NgTemplateOutlet],
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'cpui-toast',
    '[class.has-button]': '!!toast().buttonLabel()',
    '[attr.data-cpui-variant]': 'toast().variant === "default" ? null : toast().variant',
    '[class.showing]': 'state() === "showing"',
    '[class.replacing]': 'state() === "replacing"',
    '[class.hiding]': 'state() === "hiding"',
    '[attr.inert]': 'state() === "hiding" ? "" : null',
    '(pointerenter)': 'inhibit("hover", true)',
    '(pointerleave)': 'inhibit("hover", false)',
    '(pointerdown)': 'inhibit("press", true)',
    '(pointerup)': 'inhibit("press", false)',
    '(focusin)': 'inhibit("focus", true)',
    '(focusout)': 'inhibit("focus", false)',
  },
  template: `
    @if (status(); as s) {
      <cpui-icon class="status-icon" [name]="s.icon" [label]="s.label" />
    }
    @if (toast().customTitle(); as custom) {
      <!-- adw-toast-widget.c: the custom title widget takes the title label's place. -->
      <span class="title custom"><ng-container [ngTemplateOutlet]="custom" [ngTemplateOutletContext]="{ $implicit: toast() }" /></span>
    } @else {
      <span class="heading title" [attr.title]="toast().title()">{{ toast().title() }}</span>
    }
    @if (toast().buttonLabel(); as label) {
      <button cpui-button (click)="onButton()">{{ label }}</button>
    }
    <button cpui-button circular flat [attr.aria-label]="closeLabel" [attr.title]="closeLabel" (click)="toast().dismiss()">
      <cpui-icon name="window-close-symbolic" />
    </button>
  `,
})
export class CpuiToastWidget {
  private readonly el = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  readonly toast = input.required<CpuiToast>();
  readonly state = input<'showing' | 'replacing' | 'shown' | 'hiding'>('showing');
  protected readonly closeLabel = CLOSE;
  protected readonly status = computed(() => {
    const v = this.toast().variant;
    return v === 'default' ? null : { icon: __STATUS_ICONS[v], label: __statusLabel(v) };
  });
  private readonly inhibitors = new Set<string>();
  /** Whether hover, focus or a press holds the timeout (inhibit_hide / uninhibit_hide). */
  readonly inhibitChanged = output<boolean>();

  /** Internal: the title's text as shown, custom titles included. */
  __titleText(): string {
    return this.el.querySelector('.title')?.textContent?.replace(/\s+/g, ' ').trim() ?? '';
  }

  protected onButton(): void {
    this.toast().__click();
  }

  protected inhibit(reason: string, on: boolean): void {
    if (on) this.inhibitors.add(reason);
    else this.inhibitors.delete(reason);
    this.inhibitChanged.emit(this.inhibitors.size > 0);
  }
}

interface Shown {
  toast: CpuiToast;
  state: 'showing' | 'replacing' | 'shown' | 'hiding';
  key: number;
}

let nextKey = 0;

/**
 * Shows toasts over its content, at the bottom (CpuiToastOverlay). Role group.
 *
 * ```html
 * <cpui-toast-overlay #toasts>…the page…</cpui-toast-overlay>
 * ```
 *
 * One toast at a time: others queue (high priority ones go first and put the
 * shown one back in the queue). A toast hides after its timeout, which waits
 * while it is hovered, focused or pressed and while the page is hidden.
 * Escape inside the overlay dismisses the shown toast. Each toast is announced.
 * Without an `cpui-toast-overlay`, `CpuiToastService` uses one at the bottom of the page.
 */
@Component({
  selector: 'cpui-toast-overlay',
  exportAs: 'cpuiToastOverlay',
  imports: [CpuiToastWidget],
  styleUrl: './toast.scss',
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'cpui-toast-overlay',
    role: 'group',
    '(keydown.escape)': 'onEscape($event)',
  },
  template: `
    <ng-content />
    <div class="toasts">
      @for (s of shown(); track s.key) {
        <cpui-toast-widget [toast]="s.toast" [state]="s.state" (inhibitChanged)="onInhibit(s, $event)"
                          (animationend)="onAnimationEnd(s, $event)" />
      }
    </div>
  `,
})
export class CpuiToastOverlay {
  private readonly announcer = inject(LiveAnnouncer);
  private readonly document = inject(DOCUMENT);
  private readonly element = inject(ElementRef).nativeElement as HTMLElement;
  private readonly service = inject(CpuiToastService);
  private readonly injector = inject(Injector);
  private readonly widgets = viewChildren(CpuiToastWidget);

  protected readonly shown = signal<Shown[]>([]);
  private queue: CpuiToast[] = [];
  private current: Shown | null = null;
  private timer: ReturnType<typeof setTimeout> | undefined;
  private remaining = 0;
  private startedAt = 0;
  private inhibited = false;

  constructor() {
    this.service.__register(this);
    const destroyRef = inject(DestroyRef);
    destroyRef.onDestroy(() => {
      this.service.__unregister(this);
      clearTimeout(this.timer);
    });
    afterNextRender(() => {
      // GTK stops the timeout while the window is not shown.
      const onVisibility = () => this.updateTimer();
      this.document.addEventListener('visibilitychange', onVisibility);
      destroyRef.onDestroy(() => this.document.removeEventListener('visibilitychange', onVisibility));
    });
  }

  /** Shows `toast`, or queues it (adw_toast_overlay_add_toast). Adding the shown toast again restarts its timeout. */
  add(toast: CpuiToast): void {
    if (toast.__overlay === this) {
      if (this.current?.toast === toast) this.restartTimer();
      else this.bump(toast);
      return;
    }
    if (toast.__overlay) throw new Error(`cpui-toast-overlay: "${toast.title()}" was already added to another overlay.`);
    toast.__overlay = this;
    if (!this.current) {
      this.show(toast, false);
    } else if (toast.priority === 'high') {
      this.queue.unshift(this.current.toast);
      this.hideCurrent();
      this.show(toast, true);
    } else {
      this.queue.push(toast);
    }
  }

  /** Dismisses the shown toast and empties the queue (adw_toast_overlay_dismiss_all). */
  dismissAll(): void {
    for (const t of this.queue.splice(0)) t.dismiss();
    this.current?.toast.dismiss();
  }

  /** Internal: a toast was dismissed. */
  __dismissed(toast: CpuiToast): void {
    this.queue = this.queue.filter((t) => t !== toast);
    if (this.current?.toast !== toast) return;
    this.hideCurrent();
    const next = this.queue.shift();
    if (next) this.show(next, true);
  }

  protected onEscape(event: Event): void {
    if (!this.current) return;
    event.stopPropagation();
    this.current.toast.dismiss();
  }

  protected onAnimationEnd(s: Shown, event: AnimationEvent): void {
    if (event.target !== event.currentTarget) return;
    if (s.state === 'hiding') {
      this.shown.update((list) => list.filter((x) => x !== s));
    } else if (s.state === 'showing' || s.state === 'replacing') {
      this.setState(s, 'shown');
    }
  }

  private show(toast: CpuiToast, replacing: boolean): void {
    const s: Shown = { toast, state: replacing ? 'replacing' : 'showing', key: nextKey++ };
    this.current = s;
    this.shown.update((list) => [...list, s]);
    this.inhibited = false;
    this.restartTimer();
    this.announce(s);
    // Wait on rendered animations; reduced motion has none, so settle at once.
    afterNextRender(
      () => this.settleWithoutMotion(s, 'shown'),
      { injector: this.injector },
    );
  }

  /**
   * adw-toast-overlay.c show_toast: "A toast appeared: …". libadwaita has no
   * title to read for a custom title; here its rendered text is read instead,
   * once it is on screen.
   */
  private announce(s: Shown): void {
    const toast = s.toast;
    const v = toast.variant;
    // Not in libadwaita (decision 0068): the status is read first; the urgent levels interrupt.
    const politeness = v === 'error' || v === 'urgent' || v === 'critical' ? 'assertive' : 'polite';
    const withStatus = (title: string) => (v === 'default' ? title : statusTitle(__statusLabel(v), title));
    if (!toast.customTitle()) {
      this.announcer.announce(appeared(withStatus(toast.title()), toast.buttonLabel()), politeness);
      return;
    }
    afterNextRender(
      () => {
        // The newest widget: an earlier one for the same toast may still be hiding.
        const widget = [...this.widgets()].reverse().find((w) => w.toast() === toast);
        if (this.current !== s) return; // replaced before it was drawn
        this.announcer.announce(appeared(withStatus(widget?.__titleText() ?? ''), toast.buttonLabel()), politeness);
      },
      { injector: this.injector },
    );
  }

  private hideCurrent(): void {
    const s = this.current;
    this.current = null;
    clearTimeout(this.timer);
    if (!s) return;
    this.settleWithoutMotion(s, 'hiding');
  }

  private bump(toast: CpuiToast): void {
    this.queue = this.queue.filter((t) => t !== toast);
    if (toast.priority === 'high') this.queue.unshift(toast);
    else {
      // bump_sort_func: ahead of the normal ones, after the high ones.
      const i = this.queue.findIndex((t) => t.priority !== 'high');
      this.queue.splice(i < 0 ? this.queue.length : i, 0, toast);
    }
  }

  private setState(s: Shown, state: Shown['state']): void {
    s.state = state;
    this.shown.update((list) => [...list]);
  }

  protected onInhibit(s: Shown, inhibited: boolean): void {
    if (s !== this.current) return;
    this.inhibited = inhibited;
    this.updateTimer();
  }

  private restartTimer(): void {
    this.remaining = (this.current?.toast.timeout ?? 0) * 1000;
    this.updateTimer();
  }

  private settleWithoutMotion(s: Shown, state: 'shown' | 'hiding'): void {
    const animations = typeof this.element.getAnimations === 'function'
      ? this.element.getAnimations({ subtree: true })
      : [];
    if (animations.length === 0) {
      if (state === 'shown') this.setState(s, 'shown');
      else this.shown.update((list) => list.filter((x) => x !== s));
    } else {
      this.setState(s, state);
    }
  }

  private updateTimer(): void {
    if (this.timer !== undefined) {
      clearTimeout(this.timer);
      this.timer = undefined;
      this.remaining -= performance.now() - this.startedAt;
    }
    const toast = this.current?.toast;
    if (!toast || toast.timeout === 0 || this.inhibited || this.document.visibilityState === 'hidden') return;
    this.startedAt = performance.now();
    this.timer = setTimeout(() => toast.dismiss(), Math.max(0, this.remaining));
  }

}

/**
 * Shows toasts (CpuiToastOverlay.add_toast) in the most recently created
 * `cpui-toast-overlay`, or in one at the bottom of the page.
 *
 * ```ts
 * const toast = inject(CpuiToastService).add({ title: 'Order signed', buttonLabel: 'Undo' });
 * toast.buttonClicked.subscribe(() => undo());
 * ```
 */
@Injectable({ providedIn: 'root' })
export class CpuiToastService {
  private readonly appRef = inject(ApplicationRef);
  private readonly envInjector = inject(EnvironmentInjector);
  private readonly document = inject(DOCUMENT);
  private readonly overlays: CpuiToastOverlay[] = [];
  private pageOverlay: CpuiToastOverlay | null = null;

  /** Creates a toast and shows it. */
  add(options: ToastOptions | CpuiToast): CpuiToast {
    const toast = options instanceof CpuiToast ? options : new CpuiToast(options);
    (this.overlays.at(-1) ?? this.ensurePageOverlay()).add(toast);
    return toast;
  }

  /** Internal. */
  __register(overlay: CpuiToastOverlay): void {
    if (overlay !== this.pageOverlay) this.overlays.push(overlay);
  }

  /** Internal. */
  __unregister(overlay: CpuiToastOverlay): void {
    const i = this.overlays.indexOf(overlay);
    if (i >= 0) this.overlays.splice(i, 1);
  }

  private ensurePageOverlay(): CpuiToastOverlay {
    if (!this.pageOverlay) {
      const host = this.document.createElement('div');
      host.className = 'cpui-toast-page';
      this.document.body.append(host);
      const ref = createComponent(CpuiToastOverlay, { environmentInjector: this.envInjector, hostElement: host });
      this.pageOverlay = ref.instance;
      this.__unregister(ref.instance);
      this.appRef.attachView(ref.hostView);
    }
    return this.pageOverlay;
  }
}
