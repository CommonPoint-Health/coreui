// SPDX-License-Identifier: LGPL-3.0-or-later
// Behaviour modelled on libadwaita src/adw-navigation-view.c (CpuiNavigationPage) (LGPL-2.1-or-later), used under LGPL-3.0-or-later.
import { NgTemplateOutlet } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  Directive,
  ElementRef,
  InjectionToken,
  Injector,
  TemplateRef,
  ViewEncapsulation,
  booleanAttribute,
  computed,
  contentChild,
  forwardRef,
  inject,
  input,
  output,
  signal,
  type Signal,
  viewChild,
} from '@angular/core';
import { ActivatedRoute, Router, isActive, type UrlTree } from '@angular/router';
import { InteractivityChecker } from '@angular/cdk/a11y';
import { CpuiButton } from 'commonpoint-health-coreui/button';
import { CPUI_HEADER_BAR_CONTEXT, type CpuiHeaderBarContext } from 'commonpoint-health-coreui/header-bar';
import { CpuiIcon } from 'commonpoint-health-coreui/icon';
import { CpuiTooltip } from 'commonpoint-health-coreui/tooltip';
import { __uniqueId as uniqueId, __tabbables } from 'commonpoint-health-coreui';

/** Router commands or a URL, as `routerLink` takes them. */
export type NavigationPageLink = string | readonly unknown[];

/**
 * Where a page is in its container's transition. `shown` / `hidden` outside
 * transitions; during one the page that slides is `entering` (push) or
 * `leaving` (pop), the page underneath `below` (dimmed while the other slides).
 */
export type NavigationPageState = 'shown' | 'hidden' | 'entering' | 'leaving' | 'below-push' | 'below-pop';

/**
 * What holds a navigation page: CpuiNavigationView or CpuiNavigationSplitView.
 * Internal; the header bar reaches it through the page's CPUI_HEADER_BAR_CONTEXT.
 */
export interface CpuiNavigationHost {
  /** Whether the page shows a back button: it can be popped / the split view is collapsed on it. */
  canGoBack(page: CpuiNavigationPage): boolean;
  /** What a back button on the page does (pop, or hide the content of a collapsed split view). */
  goBack(page: CpuiNavigationPage): void;
  /** The title of the page going back leads to (the back button's tooltip); empty if it has none. */
  backTitle(page: CpuiNavigationPage): string;
  /** The page's place in the container's transition. */
  pageState(page: CpuiNavigationPage): NavigationPageState;
}

/** The navigation view or split view a page is in. Internal. */
export const CPUI_NAVIGATION_HOST = new InjectionToken<CpuiNavigationHost>('CPUI_NAVIGATION_HOST');

/** The navigation page a widget is in. Internal. */
export const CPUI_NAVIGATION_PAGE = new InjectionToken<CpuiNavigationPage>('CPUI_NAVIGATION_PAGE');

/**
 * Content created when the page is pushed and destroyed when it is popped
 * (a fresh page each time): `<ng-template cpuiNavigationPageContent>`.
 */
@Directive({ selector: 'ng-template[cpuiNavigationPageContent]' })
export class CpuiNavigationPageContent {
  readonly template = inject<TemplateRef<unknown>>(TemplateRef);
}

/**
 * A page of an `cpui-navigation-view` or a pane of an
 * `cpui-navigation-split-view` (CpuiNavigationPage): a group named by its title.
 * Put a header bar with the title and a back button at its top.
 */
@Component({
  selector: 'cpui-navigation-page',
  exportAs: 'cpuiNavigationPage',
  imports: [NgTemplateOutlet, CpuiButton, CpuiIcon, CpuiTooltip],
  template: `
    <!-- adw-back-button.c: go-previous, .back, accessible label "Back", tooltip the previous page's title. -->
    <ng-template #backButton>
      <button cpui-button class="back" [attr.aria-label]="backLabel" [cpuiTooltip]="backTooltip()"
              (click)="goBack()"><cpui-icon name="go-previous-symbolic" /></button>
    </ng-template>
    <ng-content />
    @if (lazy(); as lazy) {
      @if (state() !== 'hidden') {
        <ng-container [ngTemplateOutlet]="lazy.template" />
      }
    }
  `,
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [
    { provide: CPUI_NAVIGATION_PAGE, useExisting: forwardRef(() => CpuiNavigationPage) },
    // Header bars on the page show its title and back button (adw-header-bar.c finds the page by walking up).
    { provide: CPUI_HEADER_BAR_CONTEXT, useFactory: () => inject(CpuiNavigationPage).headerBarContext },
  ],
  host: {
    class: 'cpui-navigation-page',
    role: 'group',
    '[id]': 'id',
    '[attr.aria-label]': 'title() || null',
    '[hidden]': 'state() === "hidden"',
    '[class.entering]': 'state() === "entering"',
    '[class.leaving]': 'state() === "leaving"',
    '[class.below-push]': 'state() === "below-push"',
    '[class.below-pop]': 'state() === "below-pop"',
  },
})
export class CpuiNavigationPage {
  private readonly host = inject(CPUI_NAVIGATION_HOST, { optional: true });
  private readonly injector = inject(Injector);
  /** @internal */
  readonly el = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  /** @internal */
  readonly id = uniqueId('cpui-navigation-page');

  /** The page's title (CpuiNavigationPage:title): its name, and what a header bar shows. */
  readonly title = input<string>('');
  /** Identifies the page for push / pop by tag (CpuiNavigationPage:tag). */
  readonly tag = input<string>('');
  /** Whether the user can pop this page: back button, Escape, Alt+Left (CpuiNavigationPage:can-pop). */
  readonly canPop = input(true, { transform: booleanAttribute });
  /** Router commands (or a URL) for this page: the view follows the route when its pages have links. */
  readonly link = input<NavigationPageLink | null>(null);

  /** The page starts to show, as its transition starts (CpuiNavigationPage::showing); `shown` or `hidden` follows. */
  readonly showing = output<void>();
  /** The page became visible, after its transition (CpuiNavigationPage::shown). */
  readonly shown = output<void>();
  /** The page starts to hide, as its transition starts (CpuiNavigationPage::hiding); `hidden` or `shown` follows. */
  readonly hiding = output<void>();
  /** The page stopped being visible, after its transition (CpuiNavigationPage::hidden). */
  readonly hidden = output<void>();

  protected readonly lazy = contentChild(CpuiNavigationPageContent);

  protected readonly backLabel = $localize`:@@cpui.navigation.back:Back`;
  protected readonly backTooltip = computed(() => this.host?.backTitle(this) || this.backLabel);
  private readonly backButtonTemplate = viewChild.required<TemplateRef<unknown>>('backButton');
  private readonly parentContext = inject(CPUI_HEADER_BAR_CONTEXT, { optional: true, skipSelf: true });

  /**
   * @internal What header bars on the page get: its title and, while it can go
   * back, the back button; title buttons come from the container around it (a dialog).
   */
  readonly headerBarContext: CpuiHeaderBarContext = {
    title: computed(() => this.title() || this.parentContext?.title?.() || ''),
    hideDefaultTitle: computed(() => this.parentContext?.hideDefaultTitle?.() ?? false),
    backButton: computed(() => (this.canGoBack() ? this.backButtonTemplate() : null)),
    startTitleButtons: computed(() => this.parentContext?.startTitleButtons?.() ?? null),
    endTitleButtons: computed(() => this.parentContext?.endTitleButtons?.() ?? null),
  };

  private readonly fallbackState = signal<NavigationPageState>('shown');
  /** @internal Where the page is in its container's transition. */
  readonly state: Signal<NavigationPageState> = computed(() =>
    this.host ? this.host.pageState(this) : this.fallbackState(),
  );

  /** Whether a header bar on this page shows a back button (and Escape pops). */
  readonly canGoBack = computed(() => this.host?.canGoBack(this) ?? false);

  /** Goes back from this page: what a header bar's back button does. */
  goBack(): void {
    this.host?.goBack(this);
  }

  /** @internal The link as a URL tree, if the page is routed. */
  readonly urlTree = computed<UrlTree | null>(() => {
    const link = this.link();
    if (link === null) return null;
    const router = this.injector.get(Router);
    const relativeTo = this.injector.get(ActivatedRoute, null);
    return typeof link === 'string'
      ? router.parseUrl(link)
      : router.createUrlTree([...link], relativeTo ? { relativeTo } : {});
  });

  private readonly activeSignal = computed<Signal<boolean> | null>(() => {
    const tree = this.urlTree();
    return tree ? isActive(tree, this.injector.get(Router), { paths: 'subset', queryParams: 'ignored' }) : null;
  });

  /** @internal Whether the page's link is part of the active route. */
  readonly routeActive = computed(() => this.activeSignal()?.() ?? false);
}

/** The first element in `root` that takes keyboard focus, else `root` itself. Internal. */
export function firstFocusable(root: HTMLElement, checker: InteractivityChecker): HTMLElement {
  return __tabbables(root, checker)[0] ?? root;
}
