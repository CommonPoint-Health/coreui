// SPDX-License-Identifier: LGPL-3.0-or-later
import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { AdwButton, AdwButtonContent, AdwToggleButton } from 'adwaita-clinical/button';
import { AdwIcon } from 'adwaita-clinical/icon';
import { AdwIconLink } from 'adwaita-clinical/icon-link';
import { AdwLink } from 'adwaita-clinical/link';
import { AdwLinked } from 'adwaita-clinical/linked';
import {
  AdwContextMenu,
  AdwMenuBar,
  AdwMenuBarItem,
  AdwMenuButton,
  AdwMenuItem,
  AdwMenuSection,
  AdwPopoverMenu,
  AdwSplitButton,
} from 'adwaita-clinical/menu';
import { AdwShortcutLabel } from 'adwaita-clinical/shortcuts';
import { AdwToggle, AdwToggleGroup } from 'adwaita-clinical/toggle-group';
import { AdwTooltip } from 'adwaita-clinical/tooltip';

@Component({
  selector: 'demo-buttons-page',
  imports: [
    AdwButton,
    AdwButtonContent,
    AdwIcon,
    AdwIconLink,
    AdwLink,
    AdwLinked,
    AdwContextMenu,
    AdwMenuBar,
    AdwMenuBarItem,
    AdwMenuButton,
    AdwMenuItem,
    AdwMenuSection,
    AdwPopoverMenu,
    AdwShortcutLabel,
    AdwSplitButton,
    AdwToggle,
    AdwToggleButton,
    AdwToggleGroup,
    AdwTooltip,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="demo-page">
      <section class="demo-section" aria-labelledby="btn-variants">
        <h2 class="title-4" id="btn-variants">Variants</h2>
        <p class="dimmed">Terra emphasis maps to suggested, de-emphasis to flat, neutral to default.</p>
        <div class="demo-row">
          <button adw-button>Default</button>
          <button adw-button variant="suggested">Suggested</button>
          <button adw-button variant="destructive">Destructive</button>
          <button adw-button flat>Flat</button>
          <button adw-button raised>Raised</button>
          <button adw-button pill variant="suggested">Pill</button>
          <button adw-button disabled>Disabled</button>
          <button adw-button variant="suggested" disabled>Disabled suggested</button>
        </div>
        <div class="demo-row">
          <button adw-button aria-label="Add" adwTooltip="Add"><adw-icon name="list-add-symbolic" /></button>
          <button adw-button circular aria-label="Edit" adwTooltip="Edit"><adw-icon name="document-edit-symbolic" /></button>
          <button adw-button flat aria-label="Delete" adwTooltip="Delete"><adw-icon name="user-trash-symbolic" /></button>
          <button adw-button><adw-button-content iconName="printer-symbolic" label="Print" /></button>
          <button adw-button variant="suggested"><adw-button-content iconName="list-add-symbolic" label="New Order" /></button>
          <a adw-button href="#/overview">Link as button</a>
        </div>
        <div class="demo-row osd-row">
          <div class="osd demo-osd">
            <button adw-button osd aria-label="Play" adwTooltip="Play"><adw-icon name="media-playback-start-symbolic" /></button>
            <button adw-button osd circular aria-label="Next" adwTooltip="Next"><adw-icon name="go-next-symbolic" /></button>
          </div>
        </div>
      </section>

      <section class="demo-section" aria-labelledby="btn-toggle">
        <h2 class="title-4" id="btn-toggle">Toggle buttons and toggle groups</h2>
        <div class="demo-row">
          <button adw-toggle-button [(active)]="bold">Bold</button>
          <button adw-toggle-button flat aria-label="Pin" adwTooltip="Pin" [(active)]="pinned">
            <adw-icon name="view-pin-symbolic" />
          </button>
          <span class="dimmed">bold = {{ bold() }}, pinned = {{ pinned() }}</span>
        </div>
        <div class="demo-row">
          <adw-toggle-group aria-label="View" [(active)]="view">
            <button adw-toggle name="day">Day</button>
            <button adw-toggle name="week">Week</button>
            <button adw-toggle name="month">Month</button>
            <button adw-toggle name="year" disabled>Year</button>
          </adw-toggle-group>
          <adw-toggle-group aria-label="Layout" round [(active)]="layout">
            <button adw-toggle name="list" aria-label="List"><adw-icon name="view-list-symbolic" /></button>
            <button adw-toggle name="grid" aria-label="Grid"><adw-icon name="view-grid-symbolic" /></button>
          </adw-toggle-group>
          <adw-toggle-group aria-label="Flat group" flat [(active)]="flatChoice">
            <button adw-toggle name="a">Flat A</button>
            <button adw-toggle name="b">Flat B</button>
          </adw-toggle-group>
          <span class="dimmed">{{ view() }} · {{ layout() }} · {{ flatChoice() }}</span>
        </div>
      </section>

      <section class="demo-section" aria-labelledby="btn-linked">
        <h2 class="title-4" id="btn-linked">Linked buttons</h2>
        <div class="demo-row">
          <div adwLinked>
            <button adw-button aria-label="Previous" adwTooltip="Previous"><adw-icon name="go-previous-symbolic" /></button>
            <button adw-button>Today</button>
            <button adw-button aria-label="Next" adwTooltip="Next"><adw-icon name="go-next-symbolic" /></button>
          </div>
          <div adwLinked>
            <button adw-button variant="suggested">Sign</button>
            <button adw-menu-button variant="suggested" aria-label="More sign options" [menu]="signMenu"></button>
          </div>
        </div>
      </section>

      <section class="demo-section" aria-labelledby="btn-menus">
        <h2 class="title-4" id="btn-menus">Menu buttons and split buttons</h2>
        <div class="demo-row">
          <button adw-menu-button iconName="open-menu-symbolic" aria-label="Chart menu" [menu]="chartMenu"></button>
          <button adw-menu-button label="Sort" [menu]="sortMenu"></button>
          <button adw-menu-button label="Up" direction="up" [menu]="signMenu"></button>
          <button adw-menu-button iconName="view-more-symbolic" aria-label="More" flat [menu]="chartMenu"></button>
          <adw-split-button label="Sign" variant="suggested" [menu]="signMenu" />
          <adw-split-button iconName="printer-symbolic" aria-label="Print" [menu]="signMenu" />
        </div>
        <p class="dimmed">Sort: {{ sortBy() }} ({{ ascending() ? 'ascending' : 'descending' }}), show inactive: {{ showInactive() }}</p>
      </section>

      <section class="demo-section" aria-labelledby="btn-menubar">
        <h2 class="title-4" id="btn-menubar">Menu bar and context menu</h2>
        <p class="dimmed">
          The menu bar is one tab stop: Left / Right move between menus, Down or Enter opens one. Right-click a patient
          (or focus it and press Shift+F10 or the Menu key) for its context menu.
        </p>
        <adw-menu-bar aria-label="Chart">
          <button adw-menu-bar-item [menu]="chartMenu">Chart</button>
          <button adw-menu-bar-item [menu]="sortMenu">View</button>
          <button adw-menu-bar-item [menu]="signMenu">Sign</button>
        </adw-menu-bar>
        <div class="demo-row">
          @for (patient of patients; track patient) {
            <button adw-button [adwContextMenu]="patientMenu" [adwContextMenuContext]="patient"
                    (menuOpened)="menuPatient.set($any($event))">{{ patient }}</button>
          }
        </div>
        <p class="dimmed">Context menu last opened for: {{ menuPatient() ?? '–' }}</p>
      </section>

      <section class="demo-section" aria-labelledby="btn-links">
        <h2 class="title-4" id="btn-links">Links</h2>
        <p>
          Inline links: <a adw-link href="#/lists">lists page</a>,
          <a adw-link href="https://gitlab.gnome.org/GNOME/libadwaita" target="_blank" rel="noopener">libadwaita (new tab)</a>,
          <a adw-link href="#/data" disabled>disabled link</a>.
        </p>
        <div class="demo-row">
          <a adw-link standalone href="#/feedback">Standalone link</a>
          <button adw-link>Link-styled button</button>
        </div>
        <span class="heading">Icon links</span>
        <div class="demo-row demo-wrap">
          <a adw-icon-link iconName="document-open-symbolic" href="#/lists">Discharge summary</a>
          <a adw-icon-link iconName="calendar-symbolic" iconPosition="end" href="#/forms">Next appointment</a>
          <a adw-icon-link external href="https://gitlab.gnome.org/GNOME/libadwaita" target="_blank" rel="noopener">libadwaita</a>
          <a adw-icon-link iconName="people-symbolic" href="#/data" visited>Care team (visited)</a>
          <a adw-icon-link iconName="document-open-symbolic" href="#/data" disabled>Disabled</a>
        </div>
        <p>
          In running text: review the <a adw-icon-link iconName="document-open-symbolic" href="#/lists">prior authorization letter</a>
          before scheduling.
        </p>
      </section>

      <section class="demo-section" aria-labelledby="btn-keys">
        <h2 class="title-4" id="btn-keys">Shortcut labels</h2>
        <div class="demo-row">
          <adw-shortcut-label accelerator="<Primary>s" />
          <adw-shortcut-label accelerator="<Primary><Shift>z" />
          <adw-shortcut-label accelerator="F1...F12" />
          <adw-shortcut-label accelerator="<Alt>Page_Down" />
        </div>
      </section>
    </div>

    <adw-popover-menu #chartMenu aria-label="Chart">
      <adw-menu-section>
        <button adw-menu-item accel="Ctrl+N">New Note</button>
        <button adw-menu-item>Print Chart</button>
        <button adw-menu-item disabled>Export (disabled)</button>
      </adw-menu-section>
      <adw-menu-section>
        <button adw-menu-item [submenu]="shareMenu">Share</button>
      </adw-menu-section>
    </adw-popover-menu>
    <adw-popover-menu #shareMenu label="Share" aria-label="Share">
      <button adw-menu-item>Secure Message</button>
      <button adw-menu-item>Referral</button>
    </adw-popover-menu>
    <adw-popover-menu #sortMenu aria-label="Sort">
      <adw-menu-section label="Sort by">
        <button adw-menu-item-radio [checked]="sortBy() === 'name'" (activated)="sort('name')">Name</button>
        <button adw-menu-item-radio [checked]="sortBy() === 'date'" (activated)="sort('date')">Date</button>
        <button adw-menu-item-radio [checked]="sortBy() === 'priority'" (activated)="sort('priority')">Priority</button>
      </adw-menu-section>
      <adw-menu-section>
        <button adw-menu-item-check [(checked)]="ascending">Ascending</button>
        <button adw-menu-item-check [(checked)]="showInactive">Show inactive</button>
      </adw-menu-section>
    </adw-popover-menu>
    <adw-popover-menu #patientMenu aria-label="Patient">
      <button adw-menu-item>Open Chart</button>
      <button adw-menu-item>Copy MRN</button>
      <adw-menu-section>
        <button adw-menu-item>Discharge</button>
      </adw-menu-section>
    </adw-popover-menu>
    <adw-popover-menu #signMenu aria-label="Sign options">
      <button adw-menu-item>Sign and Close</button>
      <button adw-menu-item>Sign and Send</button>
    </adw-popover-menu>
  `,
  styles: `
    .demo-wrap {
      flex-wrap: wrap;
    }
    .demo-osd {
      display: flex;
      gap: 12px;
      padding: 12px;
      border-radius: 12px;
    }
  `,
})
export class ButtonsPage {
  protected readonly bold = signal(false);
  protected readonly pinned = signal(true);
  protected readonly view = signal<string | null>('week');
  protected readonly layout = signal<string | null>('list');
  protected readonly flatChoice = signal<string | null>('a');
  protected readonly sortBy = signal('name');
  protected readonly ascending = signal(true);
  protected readonly showInactive = signal(false);
  protected readonly patients = ['Ada Lovelace', 'Ben Franklin', 'Carmen Ruiz'];
  protected readonly menuPatient = signal<string | null>(null);

  protected sort(by: string): void {
    this.sortBy.set(by);
  }
}
