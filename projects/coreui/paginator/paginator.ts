// SPDX-License-Identifier: LGPL-3.0-or-later
// Not in libadwaita or GTK (decision 0057); API shape after Terra terra-paginator.
import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  Injector,
  LOCALE_ID,
  ViewEncapsulation,
  afterNextRender,
  booleanAttribute,
  computed,
  inject,
  input,
  model,
  numberAttribute,
} from '@angular/core';
import { LiveAnnouncer } from '@angular/cdk/a11y';
import { CpuiButton } from 'commonpoint-health-coreui/button';
import { CpuiDropdown, CpuiOption } from 'commonpoint-health-coreui/dropdown';
import { CpuiIcon } from 'commonpoint-health-coreui/icon';
import { __uniqueId as uniqueId } from 'commonpoint-health-coreui';

/** A page number, or a gap (`'…'`) between page numbers. */
export type PageItem = number | '…';

/**
 * The page buttons to show: the first and last page, the current one and its
 * neighbours, with a gap where pages are left out. A gap never stands for a
 * single page (that page is shown instead).
 */
export function pageItems(page: number, pageCount: number): PageItem[] {
  if (pageCount <= 0) return [];
  const pages = new Set<number>([1, pageCount, page - 1, page, page + 1]);
  // A gap of exactly one page shows that page.
  if (page - 1 === 3) pages.add(2);
  if (page + 1 === pageCount - 2) pages.add(pageCount - 1);
  const sorted = [...pages].filter((p) => p >= 1 && p <= pageCount).sort((a, b) => a - b);
  const items: PageItem[] = [];
  for (const p of sorted) {
    const prev = items[items.length - 1];
    if (typeof prev === 'number' && p - prev > 1) items.push('…');
    items.push(p);
  }
  return items;
}

const PAGES = $localize`:@@cpui.paginator.pages:Pages`;
const PREVIOUS = $localize`:@@cpui.paginator.previous:Previous page`;
const NEXT = $localize`:@@cpui.paginator.next:Next page`;
const ROWS_PER_PAGE = $localize`:@@cpui.paginator.rows-per-page:Rows per page`;
const pageLabel = (n: string) => $localize`:@@cpui.paginator.page:Page ${n}:page:`;
const pageOf = (n: string, m: string) => $localize`:@@cpui.paginator.page-of:Page ${n}:page: of ${m}:count:`;
const range = (from: string, to: string, total: string) => $localize`:@@cpui.paginator.range:${from}:from:–${to}:to: of ${total}:total:`;

/**
 * Moves through a long list a page at a time.
 *
 * ```html
 * <cpui-paginator [length]="results().length" [(page)]="page" [(pageSize)]="pageSize" />
 * <cpui-paginator compact [length]="312" [(page)]="page" />
 * ```
 *
 * `page` is 1-based. The full layout has a rows-per-page dropdown
 * (`pageSizeOptions`), the range shown ("26–50 of 312"), and previous, page
 * and next buttons with gaps (`…`); `compact` shows previous, "Page n of m"
 * and next, for narrow widths. The buttons sit in a `nav` landmark ("Pages");
 * the current page has `aria-current="page"`, and page changes are announced.
 * Changing the page size keeps the first row of the current page in view.
 */
@Component({
  selector: 'cpui-paginator',
  exportAs: 'cpuiPaginator',
  imports: [CpuiButton, CpuiDropdown, CpuiOption, CpuiIcon],
  template: `
    @if (!compact()) {
      <div class="cpui-paginator-meta">
        @if (pageSizeOptions().length > 1) {
          <span class="dimmed" [id]="sizeLabelId">{{ rowsPerPage }}</span>
          <cpui-dropdown [aria-labelledby]="sizeLabelId" [value]="pageSize()" (valueChange)="setPageSize($event)">
            @for (size of pageSizeOptions(); track size) {
              <cpui-option [value]="size">{{ format(size) }}</cpui-option>
            }
          </cpui-dropdown>
        }
        <span class="dimmed numeric cpui-paginator-range">{{ rangeText() }}</span>
      </div>
    }
    <nav class="cpui-paginator-pages" [attr.aria-label]="ariaLabel()">
      <button cpui-button flat class="cpui-paginator-previous" [attr.aria-label]="previousLabel" [disabled]="page() <= 1" (click)="go(page() - 1, $event)">
        <cpui-icon name="go-previous-symbolic" />
      </button>
      @if (compact()) {
        <span class="numeric cpui-paginator-status">{{ statusText() }}</span>
      } @else {
        @for (item of items(); track $index) {
          @if (item === '…') {
            <span class="cpui-paginator-gap" aria-hidden="true">…</span>
          } @else {
            <button
              cpui-button
              flat
              class="cpui-paginator-page numeric"
              [class.current]="item === page()"
              [attr.aria-current]="item === page() ? 'page' : null"
              [attr.aria-label]="pageName(item)"
              (click)="go(item, $event)"
            >{{ format(item) }}</button>
          }
        }
      }
      <button cpui-button flat class="cpui-paginator-next" [attr.aria-label]="nextLabel" [disabled]="page() >= pageCount()" (click)="go(page() + 1, $event)">
        <cpui-icon name="go-next-symbolic" />
      </button>
    </nav>
  `,
  styleUrl: './paginator.scss',
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'cpui-paginator',
    '[class.compact]': 'compact()',
  },
})
export class CpuiPaginator {
  private readonly locale = inject(LOCALE_ID);
  private readonly announcer = inject(LiveAnnouncer);
  private readonly el = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly injector = inject(Injector);

  /** The current page, from 1. */
  readonly page = model(1);
  /** Rows per page. */
  readonly pageSize = model(25);
  /** The number of rows in the whole list. */
  readonly length = input(0, { transform: numberAttribute });
  /** The page sizes to offer; one or none hides the dropdown. */
  readonly pageSizeOptions = input<readonly number[]>([10, 25, 50, 100]);
  /** Previous, "Page n of m" and next only, for narrow widths. */
  readonly compact = input(false, { transform: booleanAttribute });

  protected readonly sizeLabelId = uniqueId('cpui-paginator-size');
  /** Name of the page navigation landmark (default "Pages"); give each paginator on a page its own. */
  readonly ariaLabel = input<string>(PAGES, { alias: 'aria-label' });
  protected readonly previousLabel = PREVIOUS;
  protected readonly nextLabel = NEXT;
  protected readonly rowsPerPage = ROWS_PER_PAGE;

  private readonly numberFormat = computed(() => new Intl.NumberFormat(this.locale));
  /** The number of pages (at least 1, so an empty list still has a page). */
  readonly pageCount = computed(() => Math.max(1, Math.ceil(this.length() / Math.max(1, this.pageSize()))));
  protected readonly items = computed(() => pageItems(Math.min(this.page(), this.pageCount()), this.pageCount()));
  protected readonly statusText = computed(() => pageOf(this.format(this.page()), this.format(this.pageCount())));
  protected readonly rangeText = computed(() => {
    const total = this.length();
    const from = total === 0 ? 0 : (this.page() - 1) * this.pageSize() + 1;
    const to = Math.min(this.page() * this.pageSize(), total);
    return range(this.format(from), this.format(to), this.format(total));
  });

  constructor() {
    afterNextRender(() => {
      // An app may set a page past the end (rows removed): clamp it once rendered.
      if (this.page() > this.pageCount()) this.page.set(this.pageCount());
    });
  }

  protected format(n: number): string {
    return this.numberFormat().format(n);
  }

  protected pageName(n: number): string {
    return pageLabel(this.format(n));
  }

  /** Goes to a page (clamped), announces it and keeps focus on a usable button. */
  go(page: number, event?: Event): void {
    const next = Math.min(Math.max(1, Math.round(page)), this.pageCount());
    if (next === this.page()) return;
    this.page.set(next);
    void this.announcer.announce(this.statusText(), 'polite');
    const from = event?.currentTarget as HTMLButtonElement | undefined;
    // Previous / next become disabled at the ends: move focus to the current page, or in the
    // compact layout to the other arrow, so it is not lost.
    afterNextRender(
      () => {
        if (!from?.disabled) return;
        const target =
          this.el.querySelector<HTMLElement>('[aria-current="page"]') ??
          this.el.querySelector<HTMLElement>(from.classList.contains('cpui-paginator-next') ? '.cpui-paginator-previous' : '.cpui-paginator-next');
        target?.focus();
      },
      { injector: this.injector },
    );
  }

  protected setPageSize(size: number | null): void {
    if (size === null || size === this.pageSize()) return;
    const firstRow = (this.page() - 1) * this.pageSize();
    this.pageSize.set(size);
    this.page.set(Math.floor(firstRow / size) + 1);
  }
}
