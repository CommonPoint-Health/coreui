// SPDX-License-Identifier: LGPL-3.0-or-later
// Pattern: the Nautilus path bar (nautilus-pathbar.c); not in libadwaita (decision 0056).
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  Injector,
  ViewEncapsulation,
  afterNextRender,
  computed,
  inject,
  input,
  signal,
  viewChild,
} from '@angular/core';
import { ActivatedRoute, Router, type UrlTree } from '@angular/router';
import { CpuiIcon, type IconName } from 'commonpoint-health-coreui/icon';
import { CpuiMenuButton, CpuiMenuItem, CpuiPopoverMenu } from 'commonpoint-health-coreui/menu';
import { __observeResize as observeResize } from 'commonpoint-health-coreui';

/** Router commands or a URL, as `routerLink` takes them. */
export type BreadcrumbLink = string | readonly unknown[];

/** One location in the path. The last one is the current location. */
export interface CpuiBreadcrumb {
  /** The location's name. Also the accessible name when only the icon shows. */
  readonly label: string;
  /** A URL for a plain link. */
  readonly href?: string;
  /** Router commands or a URL; resolved with the app's `Router`. Wins over `href`. */
  readonly link?: BreadcrumbLink;
  /** An icon before the label (usually on the first location). */
  readonly icon?: IconName;
}

const NAV_LABEL = $localize`:@@cpui.breadcrumbs.label:Breadcrumb`;
const hiddenLocations = (n: number) => $localize`:@@cpui.breadcrumbs.hidden:Show ${n}:count: hidden locations`;

/**
 * The path to the current location, as Nautilus's path bar shows it
 * (APG Breadcrumb).
 *
 * ```html
 * <nav cpui-breadcrumbs [items]="[
 *   { label: 'Patients', link: '/patients', icon: 'people-symbolic' },
 *   { label: 'Alvarez, Rosa', link: ['/patients', id] },
 *   { label: 'Encounters', link: ['/patients', id, 'encounters'] },
 *   { label: '2026-11-24 office visit' },
 * ]"></nav>
 * ```
 *
 * A `nav` landmark ("Breadcrumb" unless `aria-label` is set) with an ordered
 * list. Earlier locations are borderless links; the last is the current
 * location, plain text with `aria-current="page"`. A `/` separates them in
 * both directions. When the path does not fit, middle locations fold into a
 * "…" menu button, oldest first, then the first location shrinks to its icon
 * (keeping its name as the label); the current location never folds and
 * truncates last. `link` uses the app's `Router` (optional peer); plain
 * clicks navigate in the app, modified clicks open the URL as links do.
 */
@Component({
  selector: 'nav[cpui-breadcrumbs]',
  exportAs: 'cpuiBreadcrumbs',
  imports: [CpuiIcon, CpuiMenuButton, CpuiPopoverMenu, CpuiMenuItem],
  template: `
    <ol #list class="cpui-breadcrumbs-list">
      @for (item of items(); track $index; let i = $index, last = $last) {
        @if (!isFolded(i)) {
          <li class="cpui-breadcrumb" [class.current]="last" [class.icon-only]="i === 0 && firstIconOnly()">
            @if (i > 0) {
              <span class="separator" aria-hidden="true">/</span>
            }
            @if (last) {
              <span class="location" aria-current="page">
                @if (item.icon) {
                  <cpui-icon [name]="item.icon" />
                }
                <span class="label" [attr.title]="currentCut() ? item.label : null">{{ item.label }}</span>
              </span>
            } @else {
              <a
                class="location"
                [attr.href]="hrefOf(item)"
                [attr.aria-label]="i === 0 && firstIconOnly() ? item.label : null"
                [attr.title]="i === 0 && firstIconOnly() ? item.label : null"
                (click)="onLinkClick(item, $event)"
              >
                @if (item.icon) {
                  <cpui-icon [name]="item.icon" />
                }
                @if (!(i === 0 && firstIconOnly())) {
                  <span class="label">{{ item.label }}</span>
                }
              </a>
            }
          </li>
          @if (i === 0 && folded() > 0) {
            <li class="cpui-breadcrumb overflow">
              <span class="separator" aria-hidden="true">/</span>
              <button cpui-menu-button flat class="location" iconName="view-more-horizontal-symbolic" [attr.aria-label]="overflowLabel()" [menu]="overflowMenu"></button>
            </li>
          }
        }
      }
    </ol>
    <cpui-popover-menu #overflowMenu [attr.aria-label]="overflowLabel()">
      @for (item of foldedItems(); track $index) {
        <a cpui-menu-item [attr.href]="hrefOf(item)" (click)="onLinkClick(item, $event)">{{ item.label }}</a>
      }
    </cpui-popover-menu>
    <!-- Natural widths, measured off-screen so folding never depends on the folded layout. The
         0 × 0 box keeps the list out of the bar's overflow. -->
    <div class="cpui-breadcrumbs-measure-box" aria-hidden="true" inert>
      <ol #measure class="cpui-breadcrumbs-list cpui-breadcrumbs-measure">
        @for (item of items(); track $index; let i = $index) {
          <li class="cpui-breadcrumb">
            @if (i > 0) {
              <span class="separator">/</span>
            }
            <span class="location">
              @if (item.icon) {
                <cpui-icon [name]="item.icon" />
              }
              <span class="label">{{ item.label }}</span>
            </span>
          </li>
        }
        <li class="cpui-breadcrumb icon-only">
          <span class="location">@if (items()[0]?.icon; as icon) { <cpui-icon [name]="icon" /> }</span>
        </li>
        <li class="cpui-breadcrumb overflow">
          <span class="separator">/</span>
          <span class="location"><cpui-icon name="view-more-horizontal-symbolic" /></span>
        </li>
      </ol>
    </div>
  `,
  styleUrl: './breadcrumbs.scss',
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'cpui-breadcrumbs',
    '[attr.aria-label]': 'ariaLabel() ?? navLabel',
  },
})
export class CpuiBreadcrumbs {
  private readonly injector = inject(Injector);
  private readonly router = inject(Router, { optional: true });
  private readonly el = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

  /** The locations, from the root to the current one. */
  readonly items = input<readonly CpuiBreadcrumb[]>([]);
  /** The landmark's name (default "Breadcrumb"). */
  readonly ariaLabel = input<string | null>(null, { alias: 'aria-label' });

  protected readonly navLabel = NAV_LABEL;
  private readonly measure = viewChild.required<ElementRef<HTMLElement>>('measure');

  /** How many middle locations are folded into the menu (from the second one on). */
  protected readonly folded = signal(0);
  /** Whether the first location shows only its icon. */
  protected readonly firstIconOnly = signal(false);

  /** The current location is still cut once everything that can fold has: its label gets a title. */
  protected readonly currentCut = signal(false);

  protected readonly foldedItems = computed(() => this.items().slice(1, 1 + this.folded()));
  protected readonly overflowLabel = computed(() => hiddenLocations(this.folded()));

  constructor() {
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => {
      const update = () => this.fit();
      observeResize([this.el, this.measure().nativeElement], update, destroyRef, { skipHidden: true });
      update();
    });
  }

  protected isFolded(i: number): boolean {
    return i >= 1 && i <= this.folded() && i < this.items().length - 1;
  }

  /** Folds locations until the path fits: middle ones oldest first, then the first to its icon. */
  private fit(): void {
    const items = this.items();
    const rows = Array.from(this.measure().nativeElement.children) as HTMLElement[];
    const n = items.length;
    if (rows.length < n + 2) return;
    const widths = rows.slice(0, n).map((r) => r.getBoundingClientRect().width);
    const iconOnly = rows[n]!.getBoundingClientRect().width;
    const overflow = rows[n + 1]!.getBoundingClientRect().width;
    const style = getComputedStyle(this.el);
    const available =
      this.el.clientWidth - parseFloat(style.paddingInlineStart || '0') - parseFloat(style.paddingInlineEnd || '0');
    const sum = (from: number, to: number) => widths.slice(from, to).reduce((a, b) => a + b, 0);

    let folded = 0;
    let icon = false;
    const width = () => (icon ? iconOnly : (widths[0] ?? 0)) + (folded ? overflow : 0) + sum(1 + folded, n);
    // The first and the current location never fold; a path of two has nothing to fold.
    while (width() > available && folded < n - 2) folded++;
    if (width() > available && n > 1 && items[0]?.icon) icon = true;
    if (folded !== this.folded()) this.folded.set(folded);
    if (icon !== this.firstIconOnly()) this.firstIconOnly.set(icon);
    const cut = width() > available;
    if (cut !== this.currentCut()) this.currentCut.set(cut);
  }

  private urlTree(item: CpuiBreadcrumb): UrlTree | null {
    if (item.link === undefined || !this.router) return null;
    const link = item.link;
    const relativeTo = this.injector.get(ActivatedRoute, null);
    return typeof link === 'string'
      ? this.router.parseUrl(link)
      : this.router.createUrlTree([...link], relativeTo ? { relativeTo } : {});
  }

  protected hrefOf(item: CpuiBreadcrumb): string | null {
    const tree = this.urlTree(item);
    if (tree && this.router) return this.router.serializeUrl(tree);
    if (typeof item.link === 'string') return item.link;
    return item.href ?? null;
  }

  /** Plain primary clicks on router links navigate in the app; others behave as links (routerLink). */
  protected onLinkClick(item: CpuiBreadcrumb, event: MouseEvent): void {
    const tree = this.urlTree(item);
    if (!tree || !this.router) return;
    if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    void this.router.navigateByUrl(tree);
  }
}
