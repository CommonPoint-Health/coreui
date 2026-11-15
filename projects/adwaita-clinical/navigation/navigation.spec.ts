// SPDX-License-Identifier: LGPL-3.0-or-later
import { Component, inject, signal } from '@angular/core';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { AdwHeaderBar } from 'adwaita-clinical/header-bar';
import { AdwHeaderBarHarness } from 'adwaita-clinical/header-bar/testing';
import { AdwTooltipHarness } from 'adwaita-clinical/tooltip/testing';
import { ADW_NAVIGATION_PAGE, AdwNavigationPage, AdwNavigationPageContent } from './navigation-page';
import { AdwNavigationSplitView } from './navigation-split-view';
import { AdwNavigationView } from './navigation-view';
import { AdwOverlaySplitView } from './overlay-split-view';
import { ADW_SPLIT_VIEW_PANE, AdwSplitContent, AdwSplitSidebar } from './split-view-base';
import {
  AdwNavigationSplitViewHarness,
  AdwNavigationViewHarness,
  AdwOverlaySplitViewHarness,
} from './testing/navigation-harness';

/** Stands in for a header bar: reads the page it is in (convergence hook). */
@Component({
  selector: 'test-header',
  template: `
    <header>
      @if (page.canGoBack()) {
        <button class="back" (click)="page.goBack()">Back</button>
      }
      <h2>{{ page.title() }}</h2>
      <span class="pane">{{ pane?.pane }}</span>
    </header>
  `,
})
class TestHeader {
  readonly page = inject(ADW_NAVIGATION_PAGE);
  readonly pane = inject(ADW_SPLIT_VIEW_PANE, { optional: true });
}

let created = 0;
let destroyed = 0;
@Component({ selector: 'test-lazy', template: 'Lazy details' })
class Lazy {
  constructor() {
    created++;
    inject(AdwNavigationPage); // created inside its page
  }
  ngOnDestroy(): void {
    destroyed++;
  }
}

@Component({
  imports: [AdwNavigationView, AdwNavigationPage, AdwNavigationPageContent, TestHeader, Lazy],
  template: `
    <adw-navigation-view #nav [(navigationStack)]="stack" [animateTransitions]="false"
                         (pushed)="events.push('pushed ' + $event.tag())" (popped)="events.push('popped ' + $event.tag())">
      <adw-navigation-page title="Patients" tag="list">
        <test-header />
        <button class="open" (click)="nav.push('chart')">Open</button>
      </adw-navigation-page>
      <adw-navigation-page title="Chart" tag="chart">
        <test-header />
        <button class="first">Orders</button>
      </adw-navigation-page>
      <adw-navigation-page title="Details" tag="details" [canPop]="canPop()">
        <test-header />
        <ng-template adwNavigationPageContent><test-lazy /></ng-template>
      </adw-navigation-page>
    </adw-navigation-view>
  `,
})
class ViewHost {
  readonly stack = signal<readonly string[]>([]);
  readonly canPop = signal(true);
  readonly events: string[] = [];
}

describe('AdwNavigationView', () => {
  function setup() {
    const fixture = TestBed.createComponent(ViewHost);
    fixture.detectChanges();
    const loader = TestbedHarnessEnvironment.loader(fixture);
    const el = fixture.nativeElement as HTMLElement;
    const nav = fixture.debugElement.children[0]!.injector.get(AdwNavigationView);
    return { fixture, el, nav, host: fixture.componentInstance, view: () => loader.getHarness(AdwNavigationViewHarness) };
  }

  it('shows the first page as the root; pages are groups named by their title', async () => {
    const { el, view } = setup();
    expect(await (await view()).getShownPageTitles()).toEqual(['Patients']);
    const page = el.querySelector('.adw-navigation-page')!;
    expect(page.getAttribute('role')).toBe('group');
    expect(page.getAttribute('aria-label')).toBe('Patients');
    // The root has no back button.
    expect(el.querySelector('.back')).toBeNull();
  });

  it('pushes and pops by tag, emits pushed / popped and updates the stack', async () => {
    const { fixture, el, host, nav, view } = setup();
    el.querySelector<HTMLButtonElement>('.open')!.click();
    fixture.detectChanges();
    await fixture.whenStable();
    expect(host.stack()).toEqual(['list', 'chart']);
    expect(await (await view()).getVisiblePageTitle()).toBe('Chart');
    expect(host.events).toEqual(['pushed chart']);
    nav.push('details');
    nav.push('details'); // already in the stack: ignored
    fixture.detectChanges();
    expect(host.stack()).toEqual(['list', 'chart', 'details']);
    expect(nav.popToTag('list')).toBe(true);
    fixture.detectChanges();
    expect(host.stack()).toEqual(['list']);
    expect(host.events).toEqual(['pushed chart', 'pushed details', 'popped details', 'popped chart']);
  });

  it('gives the header a back button on pushed pages (convergence hook)', async () => {
    const { fixture, el, host, nav } = setup();
    nav.push('chart');
    fixture.detectChanges();
    const visible = [...el.querySelectorAll<HTMLElement>('.adw-navigation-page')].find((p) => !p.hidden)!;
    expect(visible.querySelector('h2')!.textContent).toBe('Chart');
    visible.querySelector<HTMLButtonElement>('.back')!.click();
    fixture.detectChanges();
    expect(host.stack()).toEqual(['list']);
  });

  it('moves focus into the pushed page and back on pop', async () => {
    const { fixture, el, nav } = setup();
    const open = el.querySelector<HTMLButtonElement>('.open')!;
    document.body.appendChild(fixture.nativeElement);
    open.focus();
    open.click();
    fixture.detectChanges();
    await fixture.whenStable();
    expect(document.activeElement?.classList).toContain('back');
    nav.pop();
    fixture.detectChanges();
    await fixture.whenStable();
    expect(document.activeElement).toBe(open);
    fixture.nativeElement.remove();
  });

  it('pops with Escape and Alt+Left unless the page cannot be popped', async () => {
    const { fixture, host, nav, view } = setup();
    nav.push('chart');
    fixture.detectChanges();
    const v = await view();
    await v.pressEscape();
    expect(host.stack()).toEqual(['list']);
    nav.replace(['list', 'chart', 'details']);
    fixture.detectChanges();
    await v.pressAltLeft();
    expect(host.stack()).toEqual(['list', 'chart']);
    nav.push('details');
    host.canPop.set(false);
    fixture.detectChanges();
    await v.pressEscape();
    expect(host.stack()).toEqual(['list', 'chart', 'details']);
    expect(nav.canGoBack(nav.visiblePage()!)).toBe(false);
  });

  it('creates lazy content on push and destroys it on pop', async () => {
    const { fixture, el, nav } = setup();
    created = destroyed = 0;
    expect(el.querySelector('test-lazy')).toBeNull();
    nav.replace(['list', 'details']);
    fixture.detectChanges();
    expect(el.querySelector('test-lazy')?.textContent).toBe('Lazy details');
    expect(created).toBe(1);
    nav.pop();
    fixture.detectChanges();
    expect(el.querySelector('test-lazy')).toBeNull();
    expect(destroyed).toBe(1);
  });
});

@Component({
  imports: [AdwNavigationSplitView, AdwNavigationPage, AdwSplitSidebar, AdwSplitContent, TestHeader],
  template: `
    <adw-navigation-split-view [collapsed]="collapsed()" [(showContent)]="showContent" [animateTransitions]="false"
                               [minSidebarWidth]="200" [sidebarWidthFraction]="0.3">
      <adw-navigation-page adwSplitSidebar title="Patients"><test-header /></adw-navigation-page>
      <adw-navigation-page adwSplitContent title="Chart"><test-header /></adw-navigation-page>
    </adw-navigation-split-view>
  `,
})
class SplitHost {
  readonly collapsed = signal(false);
  readonly showContent = signal(false);
}

describe('AdwNavigationSplitView', () => {
  function setup() {
    const fixture = TestBed.createComponent(SplitHost);
    fixture.detectChanges();
    const loader = TestbedHarnessEnvironment.loader(fixture);
    const el = fixture.nativeElement as HTMLElement;
    return { fixture, el, host: fixture.componentInstance, split: () => loader.getHarness(AdwNavigationSplitViewHarness) };
  }

  it('shows both panes side by side with the pane classes and the sidebar width', async () => {
    const { el, split } = setup();
    const s = await split();
    expect(await s.isCollapsed()).toBe(false);
    expect(await s.getShownPageTitles()).toEqual(['Patients', 'Chart']);
    expect(el.querySelector('.adw-split-sidebar')!.classList).toContain('sidebar-pane');
    expect(el.querySelector('.adw-split-content')!.classList).toContain('content-pane');
    const host = el.querySelector<HTMLElement>('.adw-navigation-split-view')!;
    expect(host.style.getPropertyValue('--ac-sidebar-width')).toBe('clamp(12.5rem, 30%, 17.5rem)');
    expect([...el.querySelectorAll('.pane')].map((p) => p.textContent)).toEqual(['sidebar', 'content']);
    expect(el.querySelector('.back')).toBeNull();
  });

  it('collapsed: one pane at a time; the content has a back button and Escape', async () => {
    const { fixture, el, host, split } = setup();
    host.collapsed.set(true);
    fixture.detectChanges();
    const s = await split();
    expect(await s.getShownPageTitles()).toEqual(['Patients']);
    expect(el.querySelector('.adw-split-sidebar')!.classList).not.toContain('sidebar-pane');
    host.showContent.set(true);
    fixture.detectChanges();
    expect(await s.getShownPageTitles()).toEqual(['Chart']);
    el.querySelector<HTMLButtonElement>('.back')!.click();
    fixture.detectChanges();
    expect(host.showContent()).toBe(false);
    host.showContent.set(true);
    fixture.detectChanges();
    await s.pressEscape();
    expect(host.showContent()).toBe(false);
  });
});

@Component({
  imports: [AdwOverlaySplitView, AdwSplitSidebar, AdwSplitContent],
  template: `
    <adw-overlay-split-view [collapsed]="collapsed()" [(showSidebar)]="showSidebar" [pinSidebar]="pin()">
      <nav adwSplitSidebar aria-label="Sections"><button class="in-sidebar">Section</button></nav>
      <main adwSplitContent><button class="toggle" (click)="showSidebar.set(true)">Show</button></main>
    </adw-overlay-split-view>
  `,
})
class OverlayHost {
  readonly collapsed = signal(false);
  readonly showSidebar = signal(true);
  readonly pin = signal(false);
}

describe('AdwOverlaySplitView', () => {
  function setup() {
    const fixture = TestBed.createComponent(OverlayHost);
    fixture.detectChanges();
    const loader = TestbedHarnessEnvironment.loader(fixture);
    const el = fixture.nativeElement as HTMLElement;
    return { fixture, el, host: fixture.componentInstance, split: () => loader.getHarness(AdwOverlaySplitViewHarness) };
  }

  it('side by side: the sidebar is a sidebar pane and can be hidden', async () => {
    const { fixture, el, host, split } = setup();
    const s = await split();
    expect(await s.isSidebarShown()).toBe(true);
    expect(el.querySelector('.adw-split-sidebar')!.classList).toContain('sidebar-pane');
    expect(await s.isContentInert()).toBe(false);
    host.showSidebar.set(false);
    fixture.detectChanges();
    expect(await s.isSidebarInert()).toBe(true);
  });

  it('collapsing hides the sidebar and expanding shows it, unless pinned', async () => {
    const { fixture, host } = setup();
    host.collapsed.set(true);
    fixture.detectChanges();
    expect(host.showSidebar()).toBe(false);
    host.collapsed.set(false);
    fixture.detectChanges();
    expect(host.showSidebar()).toBe(true);
    host.pin.set(true);
    host.collapsed.set(true);
    fixture.detectChanges();
    expect(host.showSidebar()).toBe(true);
  });

  it('collapsed: overlays the inert content; the shield and Escape hide it', async () => {
    const { fixture, el, host, split } = setup();
    host.collapsed.set(true);
    fixture.detectChanges();
    host.showSidebar.set(true);
    fixture.detectChanges();
    const s = await split();
    expect(el.querySelector('.adw-split-sidebar')!.classList).toContain('overlay-pane');
    expect(await s.isContentInert()).toBe(true);
    await s.clickShield();
    expect(host.showSidebar()).toBe(false);
    expect(await s.isContentInert()).toBe(false);
    host.showSidebar.set(true);
    fixture.detectChanges();
    await s.pressEscape();
    expect(host.showSidebar()).toBe(false);
  });
});

@Component({ template: '' })
class Empty {}

@Component({
  imports: [AdwNavigationView, AdwNavigationPage],
  template: `
    <adw-navigation-view #nav [animateTransitions]="false">
      <adw-navigation-page title="Patients" tag="list" link="/patients">List</adw-navigation-page>
      <adw-navigation-page title="Chart" tag="chart" link="/patients/42">Chart</adw-navigation-page>
    </adw-navigation-view>
  `,
})
class RoutedHost {}

describe('AdwNavigationView with the router', () => {
  it('follows the route and navigates on push / pop', async () => {
    TestBed.configureTestingModule({
      providers: [provideRouter([{ path: 'patients', component: Empty, children: [{ path: '42', component: Empty }] }])],
    });
    await RouterTestingHarness.create('/patients/42');
    const fixture = TestBed.createComponent(RoutedHost);
    fixture.detectChanges();
    await fixture.whenStable();
    const loader = TestbedHarnessEnvironment.loader(fixture);
    const view = await loader.getHarness(AdwNavigationViewHarness);
    expect(await view.getVisiblePageTitle()).toBe('Chart');
    const nav = fixture.debugElement.children[0]!.injector.get(AdwNavigationView);
    nav.pop();
    await fixture.whenStable();
    expect(TestBed.inject(Router).url).toBe('/patients');
    expect(await view.getVisiblePageTitle()).toBe('Patients');
    nav.push('chart');
    await fixture.whenStable();
    expect(TestBed.inject(Router).url).toBe('/patients/42');
  });
});

@Component({
  imports: [AdwNavigationView, AdwNavigationPage, AdwNavigationSplitView, AdwSplitSidebar, AdwSplitContent, AdwHeaderBar],
  template: `
    <adw-navigation-view #nav [animateTransitions]="false">
      <adw-navigation-page title="Patients" tag="list"><adw-header-bar /></adw-navigation-page>
      <adw-navigation-page title="Chart" tag="chart"><adw-header-bar /></adw-navigation-page>
      <adw-navigation-page tag="untitled"><adw-header-bar /></adw-navigation-page>
    </adw-navigation-view>
    <adw-navigation-split-view [collapsed]="collapsed()" [(showContent)]="showContent" [animateTransitions]="false">
      <adw-navigation-page adwSplitSidebar title="Sections"><adw-header-bar /></adw-navigation-page>
      <adw-navigation-page adwSplitContent title="Results"><adw-header-bar /></adw-navigation-page>
    </adw-navigation-split-view>
  `,
})
class HeaderBarHost {
  readonly collapsed = signal(false);
  readonly showContent = signal(false);
}

describe('AdwHeaderBar in navigation pages', () => {
  function setup() {
    const fixture = TestBed.createComponent(HeaderBarHost);
    fixture.detectChanges();
    const loader = TestbedHarnessEnvironment.loader(fixture);
    const nav = fixture.debugElement.query((d) => d.componentInstance instanceof AdwNavigationView)
      .componentInstance as AdwNavigationView;
    return { fixture, loader, nav };
  }

  it('shows the page title and a back button on pushed pages that pops', async () => {
    const { fixture, loader, nav } = setup();
    const root = await loader.getHarness(AdwHeaderBarHarness.with({ title: 'Patients' }));
    expect(await root.getBackButton()).toBeNull();
    nav.push('chart');
    fixture.detectChanges();
    const chart = await loader.getHarness(AdwHeaderBarHarness.with({ title: 'Chart' }));
    const back = (await chart.getBackButton())!;
    expect(await back.getAttribute('aria-label')).toBe('Back');
    await back.click();
    expect(nav.stack().map((p) => p.tag())).toEqual(['list']);
  });

  it('describes the back button with the previous page title (adw-back-button.c)', async () => {
    const { fixture, loader, nav } = setup();
    nav.push('chart');
    fixture.detectChanges();
    const toChart = await loader.getHarness(AdwTooltipHarness.with({ selector: 'button.back' }));
    expect(await toChart.getDescription()).toBe('Patients');
    nav.push('untitled');
    fixture.detectChanges();
    const toUntitled = await loader.getHarness(AdwTooltipHarness.with({ selector: 'button.back' }));
    expect(await toUntitled.getDescription()).toBe('Chart');
  });

  it('collapsed split view: the content header bar gets a back button to the sidebar', async () => {
    const { fixture, loader } = setup();
    const content = await loader.getHarness(AdwHeaderBarHarness.with({ title: 'Results' }));
    expect(await content.getBackButton()).toBeNull();
    fixture.componentInstance.collapsed.set(true);
    fixture.componentInstance.showContent.set(true);
    fixture.detectChanges();
    await (await content.getBackButton())!.click();
    expect(fixture.componentInstance.showContent()).toBe(false);
  });
});
