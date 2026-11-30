// SPDX-License-Identifier: LGPL-3.0-or-later
//
// Every icon in the CommonPoint Health CoreUI icon font, searchable, at 16 or 32 px.
// Activating a tile copies its name, ready for <cpui-icon name="…">.
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { CpuiIcon, ICON_ALIASES, ICON_SIZES, iconLayers, type IconName } from 'commonpoint-health-coreui/icon';
import { CpuiEntry, CpuiSearchEntry } from 'commonpoint-health-coreui/entry';
import { CpuiStatusPage } from 'commonpoint-health-coreui/status-page';
import { CpuiToastService } from 'commonpoint-health-coreui/toast';
import { CpuiToggle, CpuiToggleGroup } from 'commonpoint-health-coreui/toggle-group';
// The library exports the IconName type but no runtime list of names, and the
// path mapping only reaches each entry point's public API: read the generated
// glyph table directly. Demo only; apps never need the full list.
import { ICON_GLYPHS } from '../../../../projects/coreui/icon/icons.generated';

type IconFilter = 'all' | 'multicolour' | 'aliases' | 'large';

interface IconEntry {
  name: IconName;
  /** The icon an upstream GTK / libadwaita name maps to (icons/aliases.json). */
  aliasOf: IconName | undefined;
  multicolour: boolean;
  /** Drawn only at 32 px (icons/32x32/). */
  large: boolean;
}

const ICONS: readonly IconEntry[] = (Object.keys(ICON_GLYPHS) as IconName[]).map((name) => ({
  name,
  aliasOf: ICON_ALIASES[name],
  multicolour: iconLayers(name).some((layer) => layer.part !== 'foreground'),
  large: ICON_SIZES[name] === 32,
}));

@Component({
  selector: 'demo-icons-page',
  imports: [CpuiEntry, CpuiIcon, CpuiSearchEntry, CpuiStatusPage, CpuiToggle, CpuiToggleGroup],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="demo-page demo-icons-page">
      <section class="demo-section" aria-labelledby="ic-title">
        <h2 class="title-4" id="ic-title">Icon gallery</h2>
        <p class="dimmed">
          Every icon in the CommonPoint Health CoreUI icon font. Activate an icon to copy its name. Multi-colour icons take
          the success, warning, error and accent colours; aliases are the upstream GTK and libadwaita names widgets use.
        </p>
        <div class="demo-row">
          <cpui-search-entry class="demo-icons-search" (searchChanged)="query.set($event)">
            <input cpui-entry type="search" aria-label="Search icons" placeholder="Search icons" />
          </cpui-search-entry>
          <cpui-toggle-group aria-label="Show" [(active)]="filter">
            <button cpui-toggle name="all">All</button>
            <button cpui-toggle name="multicolour">Multi-colour</button>
            <button cpui-toggle name="aliases">Aliases</button>
            <button cpui-toggle name="large">32 px only</button>
          </cpui-toggle-group>
          <cpui-toggle-group aria-label="Icon size" [(active)]="size">
            <button cpui-toggle name="16">16 px</button>
            <button cpui-toggle name="32">32 px</button>
          </cpui-toggle-group>
        </div>
        <p class="caption dimmed" aria-live="polite">Showing {{ shown().length }} of {{ total }} icons</p>
      </section>

      @if (shown().length) {
        <ul class="demo-icons-grid" [style.--cpui-icon-size.px]="size()" aria-label="Icons">
          @for (icon of shown(); track icon.name) {
            <li>
              <button type="button" class="demo-icon-tile" [title]="icon.name" (click)="copy(icon.name)">
                <cpui-icon [name]="icon.name" />
                <span class="caption demo-icon-name">{{ icon.name }}</span>
                @if (icon.aliasOf) {
                  <span class="caption dimmed demo-icon-name">→ {{ icon.aliasOf }}</span>
                }
              </button>
            </li>
          }
        </ul>
      } @else {
        <cpui-status-page
          iconName="loupe-symbolic"
          title="No Icons Found"
          description="Try a different search or filter."
          compact
        />
      }
    </div>
  `,
  styles: `
    .demo-icons-page {
      max-inline-size: 1100px;
    }
    .demo-icons-search {
      flex: 1 1 240px;
    }
    .demo-icons-grid {
      display: grid;
      gap: 6px;
      grid-template-columns: repeat(auto-fill, minmax(min(100%, 150px), 1fr));
      margin: 0;
      padding: 0;
      list-style: none;
    }
    .demo-icons-grid > li {
      display: grid;
      /* ~1,300 tiles: skip layout and paint for the ones off screen. */
      content-visibility: auto;
      contain-intrinsic-size: auto 72px;
    }
    .demo-icon-tile {
      display: grid;
      gap: 6px;
      justify-items: center;
      align-content: start;
      box-sizing: border-box;
      padding: 14px 6px 10px;
      border: none;
      border-radius: 12px;
      background: none;
      color: inherit;
      font: inherit;
      text-align: center;
      cursor: pointer;
    }
    @media (hover: hover) {
      .demo-icon-tile:hover {
        background: color-mix(in srgb, currentColor 7%, transparent);
      }
    }
    .demo-icon-tile:active {
      background: color-mix(in srgb, currentColor 16%, transparent);
    }
    .demo-icon-tile:focus-visible {
      outline: 2px solid var(--accent-color);
      outline-offset: -2px;
    }
    @media (forced-colors: active) {
      .demo-icon-tile {
        border: 1px solid transparent;
      }
      .demo-icon-tile:hover {
        border-color: Highlight;
      }
    }
    .demo-icon-name {
      max-inline-size: 100%;
      overflow-wrap: anywhere;
    }
  `,
})
export class IconsPage {
  private readonly toasts = inject(CpuiToastService);

  protected readonly total = ICONS.length;
  protected readonly query = signal('');
  protected readonly filter = signal<IconFilter | null>('all');
  protected readonly size = signal<'16' | '32' | null>('16');

  protected readonly shown = computed(() => {
    const words = this.query().trim().toLowerCase().split(/\s+/).filter(Boolean);
    const filter = this.filter() ?? 'all';
    return ICONS.filter(
      (icon) =>
        (filter === 'all' ||
          (filter === 'multicolour' && icon.multicolour) ||
          (filter === 'aliases' && icon.aliasOf !== undefined) ||
          (filter === 'large' && icon.large)) &&
        words.every((word) => icon.name.includes(word) || !!icon.aliasOf?.includes(word)),
    );
  });

  protected async copy(name: IconName): Promise<void> {
    try {
      await navigator.clipboard.writeText(name);
      this.toasts.add({ title: `Copied “${name}”`, timeout: 3 });
    } catch {
      this.toasts.add({ title: `Could not copy “${name}”`, timeout: 3 });
    }
  }
}
