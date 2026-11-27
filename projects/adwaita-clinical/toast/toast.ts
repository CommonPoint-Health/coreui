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
import { AdwButton } from 'adwaita-clinical/button';
import { AdwIcon, type IconName } from 'adwaita-clinical/icon';

/** AdwToastPriority: high toasts show at once, putting the current one back in the queue. */
export type ToastPriority = 'normal' | 'high';

/**
 * Not in libadwaita (decision 0068): how urgent the message is. `default` is
 * libadwaita's toast; the others fill it with the status colour and add an
 * icon. `urgent` and `critical` are the clinical levels above `warning`.
 */
export type ToastVariant = 'default' | 'success' | 'warning' | 'error' | 'urgent' | 'critical';

/** The icon of each status (AdwBanner has the same). Internal. */
export const __STATUS_ICONS = {
  success: 'circle-check-symbolic',
  warning: 'dialog-warning-symbolic',
  error: 'dialog-error-symbolic',
  urgent: 'alarm-clock-symbolic',
  critical: 'dialog-error-symbolic',
} as const satisfies Record<Exclude<ToastVariant, 'default'>, IconName>;

/** The spoken name of a status, read before the message. Internal. */
export function __statusLabel(variant: Exclude<ToastVariant, 'default'>): string {
  switch (variant) {
    case 'success':
      return $localize`:@@adw.status.success:Success`;
    case 'warning':
      return $localize`:@@adw.status.warning:Warning`;
    case 'error':
      return $localize`:@@adw.status.error:Error`;
    case 'urgent':
      return $localize`:@@adw.status.urgent:Urgent`;
    case 'critical':
      return $localize`:@@adw.status.critical:Critical`;
  }
}

/** What a custom title template gets: the toast as `$implicit`. */
export interface ToastTitleContext {
  $implicit: AdwToast;
}

export interface ToastOptions {
  /** The text (AdwToast:title). Ignored when `customTitle` is set. */
  title?: string;
  /**
   * A template shown instead of the title (AdwToast:custom-title), e.g. an
   * avatar and a name, or a link. Its text is what screen readers hear.
   *
   * ```html
   * <ng-template #signed let-toast>Signed by <strong>Dr. Ada Lovelace</strong></ng-template>
   * ```
   */
  customTitle?: TemplateRef<ToastTitleContext>;
  /** A button's label (AdwToast:button-label). */
  buttonLabel?: string;
  /** Seconds before it hides; 0 = until dismissed (AdwToast:timeout, default 5). */
  timeout?: number;
  priority?: ToastPriority;
  /**
   * Status colour and icon (decision 0068). Error, urgent and critical toasts
   * are announced assertively. Independent of `priority`, which only orders the queue.
   */
  variant?: ToastVariant;
}

// adw-toast-overlay.c
const SHOW_DURATION = 300;
const HIDE_DURATION = 300;
const REPLACE_DURATION = 500;

const CLOSE = $localize`:@@adw.toast.dismiss:Dismiss`;
const statusTitle = (status: string, title: string) => $localize`:@@adw.toast.status-title:${status}:status:: ${title}:title:`;
const appeared = (title: string, button: string | undefined) =>
  title && button
    ? $localize`:@@adw.toast.appeared-title-button:A toast appeared: ${title}:title:, has a button: ${button}:button:`
    : title
      ? $localize`:@@adw.toast.appeared-title:A toast appeared: ${title}:title:`
      : button
        ? $localize`:@@adw.toast.appeared-button:A toast appeared, has a button: ${button}:button:`
        : $localize`:@@adw.toast.appeared:A toast appeared`;

/**
 * A toast (AdwToast): a short message with an optional button, shown at the
 * bottom of a toast overlay. Create it with `AdwToastService.add()` or
 * `new AdwToast({...})` and `overlay.add(toast)`.
 */
export class AdwToast {
  /** The title; empty while a custom title is set (adw_toast_get_title). */
  readonly title = signal('');
  /** The custom title template, shown instead of the title (AdwToast:custom-title). */
  readonly customTitle = signal<TemplateRef<ToastTitleContext> | null>(null);
  readonly buttonLabel = signal<string | undefined>(undefined);
  readonly timeout: number;
  readonly priority: ToastPriority;
  readonly variant: ToastVariant;
  private readonly dismissedSubject = new Subject<void>();
  private readonly clickedSubject = new Subject<void>();
  /** Internal: the overlay showing or queueing it. */
  __overlay: AdwToastOverlay | null = null;

  /** Emitted once it is dismissed: timeout, close button, Escape or `dismiss()` (AdwToast::dismissed). */
  readonly dismissed: Observable<void> = this.dismissedSubject.asObservable();
  /** Emitted when its button is clicked (AdwToast::button-clicked); the toast is dismissed too. */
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

/** One toast on screen (AdwToastWidget). Internal. */
@Component({
  selector: 'adw-toast-widget',
  imports: [AdwButton, AdwIcon, NgTemplateOutlet],
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'adw-toast',
    '[class.has-button]': '!!toast().buttonLabel()',
    '[attr.data-ac-variant]': 'toast().variant === "default" ? null : toast().variant',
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
      <adw-icon class="status-icon" [name]="s.icon" [label]="s.label" />
    }
    @if (toast().customTitle(); as custom) {
      <!-- adw-toast-widget.c: the custom title widget takes the title label's place. -->
      <span class="title custom"><ng-container [ngTemplateOutlet]="custom" [ngTemplateOutletContext]="{ $implicit: toast() }" /></span>
    } @else {
      <span class="heading title" [attr.title]="toast().title()">{{ toast().title() }}</span>
    }
    @if (toast().buttonLabel(); as label) {
      <button adw-button (click)="onButton()">{{ label }}</button>
    }
    <button adw-button circular flat [attr.aria-label]="closeLabel" [attr.title]="closeLabel" (click)="toast().dismiss()">
      <adw-icon name="window-close-symbolic" />
    </button>
  `,
})
export class AdwToastWidget {
  private readonly el = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  readonly toast = input.required<AdwToast>();
  readonly state = input<'showing' | 'replacing' | 'shown' | 'hiding'>('showing');
  protected readonly closeLabel = CLOSE;
  protected readonly status = computed(() => {
    const v = this.toast().variant;
    return v === 'default' ? null : { icon: __STATUS_ICONS[v], label: __statusLabel(v) };
  });
  private readonly inhibitors = new Set<string>();
  /** Whether hover, focus or a press holds the timeout (inhibit_hide / uninhibit_hide). */
  readonly inhibitChange = output<boolean>();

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
    this.inhibitChange.emit(this.inhibitors.size > 0);
  }
}

interface Shown {
  toast: AdwToast;
  state: 'showing' | 'replacing' | 'shown' | 'hiding';
  key: number;
}

let nextKey = 0;

/**
 * Shows toasts over its content, at the bottom (AdwToastOverlay). Role group.
 *
 * ```html
 * <adw-toast-overlay #toasts>…the page…</adw-toast-overlay>
 * ```
 *
 * One toast at a time: others queue (high priority ones go first and put the
 * shown one back in the queue). A toast hides after its timeout, which waits
 * while it is hovered, focused or pressed and while the page is hidden.
 * Escape inside the overlay dismisses the shown toast. Each toast is announced.
 * Without an `adw-toast-overlay`, `AdwToastService` uses one at the bottom of the page.
 */
@Component({
  selector: 'adw-toast-overlay',
  exportAs: 'adwToastOverlay',
  imports: [AdwToastWidget],
  styleUrl: './toast.scss',
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'adw-toast-overlay',
    role: 'group',
    '(keydown.escape)': 'onEscape($event)',
  },
  template: `
    <ng-content />
    <div class="toasts">
      @for (s of shown(); track s.key) {
        <adw-toast-widget [toast]="s.toast" [state]="s.state" (inhibitChange)="onInhibit(s, $event)"
                          (animationend)="onAnimationEnd(s, $event)" />
      }
    </div>
  `,
})
export class AdwToastOverlay {
  private readonly announcer = inject(LiveAnnouncer);
  private readonly document = inject(DOCUMENT);
  private readonly element = inject(ElementRef).nativeElement as HTMLElement;
  private readonly service = inject(AdwToastService);
  private readonly injector = inject(Injector);
  private readonly widgets = viewChildren(AdwToastWidget);

  protected readonly shown = signal<Shown[]>([]);
  private queue: AdwToast[] = [];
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
  add(toast: AdwToast): void {
    if (toast.__overlay === this) {
      if (this.current?.toast === toast) this.restartTimer();
      else this.bump(toast);
      return;
    }
    if (toast.__overlay) throw new Error(`adw-toast-overlay: "${toast.title()}" was already added to another overlay.`);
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
  __dismissed(toast: AdwToast): void {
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

  private show(toast: AdwToast, replacing: boolean): void {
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

  private bump(toast: AdwToast): void {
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
 * Shows toasts (AdwToastOverlay.add_toast) in the most recently created
 * `adw-toast-overlay`, or in one at the bottom of the page.
 *
 * ```ts
 * const toast = inject(AdwToastService).add({ title: 'Order signed', buttonLabel: 'Undo' });
 * toast.buttonClicked.subscribe(() => undo());
 * ```
 */
@Injectable({ providedIn: 'root' })
export class AdwToastService {
  private readonly appRef = inject(ApplicationRef);
  private readonly envInjector = inject(EnvironmentInjector);
  private readonly document = inject(DOCUMENT);
  private readonly overlays: AdwToastOverlay[] = [];
  private pageOverlay: AdwToastOverlay | null = null;

  /** Creates a toast and shows it. */
  add(options: ToastOptions | AdwToast): AdwToast {
    const toast = options instanceof AdwToast ? options : new AdwToast(options);
    (this.overlays.at(-1) ?? this.ensurePageOverlay()).add(toast);
    return toast;
  }

  /** Internal. */
  __register(overlay: AdwToastOverlay): void {
    if (overlay !== this.pageOverlay) this.overlays.push(overlay);
  }

  /** Internal. */
  __unregister(overlay: AdwToastOverlay): void {
    const i = this.overlays.indexOf(overlay);
    if (i >= 0) this.overlays.splice(i, 1);
  }

  private ensurePageOverlay(): AdwToastOverlay {
    if (!this.pageOverlay) {
      const host = this.document.createElement('div');
      host.className = 'adw-toast-page';
      this.document.body.append(host);
      const ref = createComponent(AdwToastOverlay, { environmentInjector: this.envInjector, hostElement: host });
      this.pageOverlay = ref.instance;
      this.__unregister(ref.instance);
      this.appRef.attachView(ref.hostView);
    }
    return this.pageOverlay;
  }
}
