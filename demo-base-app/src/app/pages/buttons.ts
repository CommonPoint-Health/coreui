// SPDX-License-Identifier: LGPL-3.0-or-later
import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { CpuiButton, CpuiButtonContent, CpuiToggleButton } from 'commonpoint-health-coreui/button';
import { CpuiIcon } from 'commonpoint-health-coreui/icon';
import { CpuiIconLink } from 'commonpoint-health-coreui/icon-link';
import { CpuiLink } from 'commonpoint-health-coreui/link';
import { CpuiLinked } from 'commonpoint-health-coreui/linked';
import {
  CpuiContextMenu,
  CpuiMenuBar,
  CpuiMenuBarItem,
  CpuiMenuButton,
  CpuiMenuItem,
  CpuiMenuSection,
  CpuiPopoverMenu,
  CpuiSplitButton,
} from 'commonpoint-health-coreui/menu';
import { CpuiShortcutLabel } from 'commonpoint-health-coreui/shortcuts';
import { CpuiToggle, CpuiToggleGroup } from 'commonpoint-health-coreui/toggle-group';
import { CpuiTooltip } from 'commonpoint-health-coreui/tooltip';

@Component({
  selector: 'demo-buttons-page',
  imports: [
    CpuiButton,
    CpuiButtonContent,
    CpuiIcon,
    CpuiIconLink,
    CpuiLink,
    CpuiLinked,
    CpuiContextMenu,
    CpuiMenuBar,
    CpuiMenuBarItem,
    CpuiMenuButton,
    CpuiMenuItem,
    CpuiMenuSection,
    CpuiPopoverMenu,
    CpuiShortcutLabel,
    CpuiSplitButton,
    CpuiToggle,
    CpuiToggleButton,
    CpuiToggleGroup,
    CpuiTooltip,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="demo-page">
      <section class="demo-section" aria-labelledby="btn-variants">
        <h2 class="title-4" id="btn-variants">Variants</h2>
        <p class="dimmed">Terra emphasis maps to suggested, de-emphasis to flat, neutral to default.</p>
        <div class="demo-row">
          <button cpui-button>Default</button>
          <button cpui-button variant="suggested">Suggested</button>
          <button cpui-button variant="destructive">Destructive</button>
          <button cpui-button flat>Flat</button>
          <button cpui-button raised>Raised</button>
          <button cpui-button pill variant="suggested">Pill</button>
          <button cpui-button disabled>Disabled</button>
          <button cpui-button variant="suggested" disabled>Disabled suggested</button>
        </div>
        <div class="demo-row">
          <button cpui-button aria-label="Add" cpuiTooltip="Add"><cpui-icon name="list-add-symbolic" /></button>
          <button cpui-button circular aria-label="Edit" cpuiTooltip="Edit"><cpui-icon name="document-edit-symbolic" /></button>
          <button cpui-button flat aria-label="Delete" cpuiTooltip="Delete"><cpui-icon name="user-trash-symbolic" /></button>
          <button cpui-button><cpui-button-content iconName="printer-symbolic" label="Print" /></button>
          <button cpui-button variant="suggested"><cpui-button-content iconName="list-add-symbolic" label="New Order" /></button>
          <a cpui-button href="#/overview">Link as button</a>
        </div>
        <div class="demo-row osd-row">
          <div class="osd demo-osd">
            <button cpui-button osd aria-label="Play" cpuiTooltip="Play"><cpui-icon name="media-playback-start-symbolic" /></button>
            <button cpui-button osd circular aria-label="Next" cpuiTooltip="Next"><cpui-icon name="go-next-symbolic" /></button>
          </div>
        </div>
      </section>

      <section class="demo-section" aria-labelledby="btn-toggle">
        <h2 class="title-4" id="btn-toggle">Toggle buttons and toggle groups</h2>
        <div class="demo-row">
          <button cpui-toggle-button [(active)]="bold">Bold</button>
          <button cpui-toggle-button flat aria-label="Pin" cpuiTooltip="Pin" [(active)]="pinned">
            <cpui-icon name="view-pin-symbolic" />
          </button>
          <span class="dimmed">bold = {{ bold() }}, pinned = {{ pinned() }}</span>
        </div>
        <div class="demo-row">
          <cpui-toggle-group aria-label="View" [(active)]="view">
            <button cpui-toggle name="day">Day</button>
            <button cpui-toggle name="week">Week</button>
            <button cpui-toggle name="month">Month</button>
            <button cpui-toggle name="year" disabled>Year</button>
          </cpui-toggle-group>
          <cpui-toggle-group aria-label="Layout" round [(active)]="layout">
            <button cpui-toggle name="list" aria-label="List"><cpui-icon name="view-list-symbolic" /></button>
            <button cpui-toggle name="grid" aria-label="Grid"><cpui-icon name="view-grid-symbolic" /></button>
          </cpui-toggle-group>
          <cpui-toggle-group aria-label="Flat group" flat [(active)]="flatChoice">
            <button cpui-toggle name="a">Flat A</button>
            <button cpui-toggle name="b">Flat B</button>
          </cpui-toggle-group>
          <span class="dimmed">{{ view() }} · {{ layout() }} · {{ flatChoice() }}</span>
        </div>
      </section>

      <section class="demo-section" aria-labelledby="btn-linked">
        <h2 class="title-4" id="btn-linked">Linked buttons</h2>
        <div class="demo-row">
          <div cpuiLinked>
            <button cpui-button aria-label="Previous" cpuiTooltip="Previous"><cpui-icon name="go-previous-symbolic" /></button>
            <button cpui-button>Today</button>
            <button cpui-button aria-label="Next" cpuiTooltip="Next"><cpui-icon name="go-next-symbolic" /></button>
          </div>
          <div cpuiLinked>
            <button cpui-button variant="suggested">Sign</button>
            <button cpui-menu-button variant="suggested" aria-label="More sign options" [menu]="signMenu"></button>
          </div>
        </div>
      </section>

      <section class="demo-section" aria-labelledby="btn-menus">
        <h2 class="title-4" id="btn-menus">Menu buttons and split buttons</h2>
        <div class="demo-row">
          <button cpui-menu-button iconName="open-menu-symbolic" aria-label="Chart menu" [menu]="chartMenu"></button>
          <button cpui-menu-button label="Sort" [menu]="sortMenu"></button>
          <button cpui-menu-button label="Up" direction="up" [menu]="signMenu"></button>
          <button cpui-menu-button iconName="view-more-symbolic" aria-label="More" flat [menu]="chartMenu"></button>
          <cpui-split-button label="Sign" variant="suggested" [menu]="signMenu" />
          <cpui-split-button iconName="printer-symbolic" aria-label="Print" [menu]="signMenu" />
        </div>
        <p class="dimmed">Sort: {{ sortBy() }} ({{ ascending() ? 'ascending' : 'descending' }}), show inactive: {{ showInactive() }}</p>
      </section>

      <section class="demo-section" aria-labelledby="btn-menubar">
        <h2 class="title-4" id="btn-menubar">Menu bar and context menu</h2>
        <p class="dimmed">
          The menu bar is one tab stop: Left / Right move between menus, Down or Enter opens one. Right-click a patient
          (or focus it and press Shift+F10 or the Menu key) for its context menu.
        </p>
        <cpui-menu-bar aria-label="Chart">
          <button cpui-menu-bar-item [menu]="chartMenu">Chart</button>
          <button cpui-menu-bar-item [menu]="sortMenu">View</button>
          <button cpui-menu-bar-item [menu]="signMenu">Sign</button>
        </cpui-menu-bar>
        <div class="demo-row">
          @for (patient of patients; track patient) {
            <button cpui-button [cpuiContextMenu]="patientMenu" [cpuiContextMenuContext]="patient"
                    (menuOpened)="menuPatient.set($any($event))">{{ patient }}</button>
          }
        </div>
        <p class="dimmed">Context menu last opened for: {{ menuPatient() ?? '–' }}</p>
      </section>

      <section class="demo-section" aria-labelledby="btn-links">
        <h2 class="title-4" id="btn-links">Links</h2>
        <p>
          Inline links: <a cpui-link href="#/lists">lists page</a>,
          <a cpui-link href="https://gitlab.gnome.org/GNOME/libadwaita" target="_blank" rel="noopener">libadwaita (new tab)</a>,
          <a cpui-link href="#/data" disabled>disabled link</a>.
        </p>
        <div class="demo-row">
          <a cpui-link standalone href="#/feedback">Standalone link</a>
          <button cpui-link>Link-styled button</button>
        </div>
        <span class="heading">Icon links</span>
        <div class="demo-row demo-wrap">
          <a cpui-icon-link iconName="document-open-symbolic" href="#/lists">Discharge summary</a>
          <a cpui-icon-link iconName="calendar-symbolic" iconPosition="end" href="#/forms">Next appointment</a>
          <a cpui-icon-link external href="https://gitlab.gnome.org/GNOME/libadwaita" target="_blank" rel="noopener">libadwaita</a>
          <a cpui-icon-link iconName="people-symbolic" href="#/data" visited>Care team (visited)</a>
          <a cpui-icon-link iconName="document-open-symbolic" href="#/data" disabled>Disabled</a>
        </div>
        <p>
          In running text: review the <a cpui-icon-link iconName="document-open-symbolic" href="#/lists">prior authorization letter</a>
          before scheduling.
        </p>
      </section>

      <section class="demo-section" aria-labelledby="btn-keys">
        <h2 class="title-4" id="btn-keys">Shortcut labels</h2>
        <div class="demo-row">
          <cpui-shortcut-label accelerator="<Primary>s" />
          <cpui-shortcut-label accelerator="<Primary><Shift>z" />
          <cpui-shortcut-label accelerator="F1...F12" />
          <cpui-shortcut-label accelerator="<Alt>Page_Down" />
        </div>
      </section>
    </div>

    <cpui-popover-menu #chartMenu aria-label="Chart">
      <cpui-menu-section>
        <button cpui-menu-item accel="Ctrl+N">New Note</button>
        <button cpui-menu-item>Print Chart</button>
        <button cpui-menu-item disabled>Export (disabled)</button>
      </cpui-menu-section>
      <cpui-menu-section>
        <button cpui-menu-item [submenu]="shareMenu">Share</button>
      </cpui-menu-section>
    </cpui-popover-menu>
    <cpui-popover-menu #shareMenu label="Share" aria-label="Share">
      <button cpui-menu-item>Secure Message</button>
      <button cpui-menu-item>Referral</button>
    </cpui-popover-menu>
    <cpui-popover-menu #sortMenu aria-label="Sort">
      <cpui-menu-section label="Sort by">
        <button cpui-menu-item-radio [checked]="sortBy() === 'name'" (activated)="sort('name')">Name</button>
        <button cpui-menu-item-radio [checked]="sortBy() === 'date'" (activated)="sort('date')">Date</button>
        <button cpui-menu-item-radio [checked]="sortBy() === 'priority'" (activated)="sort('priority')">Priority</button>
      </cpui-menu-section>
      <cpui-menu-section>
        <button cpui-menu-item-check [(checked)]="ascending">Ascending</button>
        <button cpui-menu-item-check [(checked)]="showInactive">Show inactive</button>
      </cpui-menu-section>
    </cpui-popover-menu>
    <cpui-popover-menu #patientMenu aria-label="Patient">
      <button cpui-menu-item>Open Chart</button>
      <button cpui-menu-item>Copy MRN</button>
      <cpui-menu-section>
        <button cpui-menu-item>Discharge</button>
      </cpui-menu-section>
    </cpui-popover-menu>
    <cpui-popover-menu #signMenu aria-label="Sign options">
      <button cpui-menu-item>Sign and Close</button>
      <button cpui-menu-item>Sign and Send</button>
    </cpui-popover-menu>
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
