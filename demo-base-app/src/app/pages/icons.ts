// SPDX-License-Identifier: LGPL-3.0-or-later
//
// Every icon in the Adwaita Clinical icon font, searchable, at 16 or 32 px.
// Activating a tile copies its name, ready for <adw-icon name="…">.
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { AdwIcon, ICON_ALIASES, ICON_SIZES, iconLayers, type IconName } from 'adwaita-clinical/icon';
import { AdwEntry, AdwSearchEntry } from 'adwaita-clinical/entry';
import { AdwStatusPage } from 'adwaita-clinical/status-page';
import { AdwToastService } from 'adwaita-clinical/toast';
import { AdwToggle, AdwToggleGroup } from 'adwaita-clinical/toggle-group';
// The library exports the IconName type but no runtime list of names, and the
// path mapping only reaches each entry point's public API: read the generated
// glyph table directly. Demo only; apps never need the full list.
import { ICON_GLYPHS } from '../../../../projects/adwaita-clinical/icon/icons.generated';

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
  imports: [AdwEntry, AdwIcon, AdwSearchEntry, AdwStatusPage, AdwToggle, AdwToggleGroup],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="demo-page demo-icons-page">
      <section class="demo-section" aria-labelledby="ic-title">
        <h2 class="title-4" id="ic-title">Icon gallery</h2>
        <p class="dimmed">
          Every icon in the Adwaita Clinical icon font. Activate an icon to copy its name. Multi-colour icons take
          the success, warning, error and accent colours; aliases are the upstream GTK and libadwaita names widgets use.
        </p>
        <div class="demo-row">
          <adw-search-entry class="demo-icons-search" (searchChanged)="query.set($event)">
            <input adw-entry type="search" aria-label="Search icons" placeholder="Search icons" />
          </adw-search-entry>
          <adw-toggle-group aria-label="Show" [(active)]="filter">
            <button adw-toggle name="all">All</button>
            <button adw-toggle name="multicolour">Multi-colour</button>
            <button adw-toggle name="aliases">Aliases</button>
            <button adw-toggle name="large">32 px only</button>
          </adw-toggle-group>
          <adw-toggle-group aria-label="Icon size" [(active)]="size">
            <button adw-toggle name="16">16 px</button>
            <button adw-toggle name="32">32 px</button>
          </adw-toggle-group>
        </div>
        <p class="caption dimmed" aria-live="polite">Showing {{ shown().length }} of {{ total }} icons</p>
      </section>

      @if (shown().length) {
        <ul class="demo-icons-grid" [style.--ac-icon-size.px]="size()" aria-label="Icons">
          @for (icon of shown(); track icon.name) {
            <li>
              <button type="button" class="demo-icon-tile" [title]="icon.name" (click)="copy(icon.name)">
                <adw-icon [name]="icon.name" />
                <span class="caption demo-icon-name">{{ icon.name }}</span>
                @if (icon.aliasOf) {
                  <span class="caption dimmed demo-icon-name">→ {{ icon.aliasOf }}</span>
                }
              </button>
            </li>
          }
        </ul>
      } @else {
        <adw-status-page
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
  private readonly toasts = inject(AdwToastService);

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
