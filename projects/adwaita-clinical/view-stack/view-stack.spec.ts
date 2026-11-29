// SPDX-License-Identifier: LGPL-3.0-or-later
import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { Dir } from '@angular/cdk/bidi';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { TestBed } from '@angular/core/testing';
import { Router, RouterLink, RouterOutlet, provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { AdwInlineViewSwitcher, AdwStackSwitcher, AdwViewSwitcher, AdwViewSwitcherBar, AdwViewSwitcherSidebar, badgeLabel } from './switchers';
import { AdwViewStack, AdwViewStackPage, AdwViewStackPageContent } from './view-stack';
import {
  AdwViewStackHarness,
  AdwViewSwitcherBarHarness,
  AdwViewSwitcherHarness,
  AdwViewSwitcherSidebarHarness,
} from './testing/view-stack-harness';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    AdwViewStack,
    AdwViewStackPage,
    AdwViewStackPageContent,
    AdwViewSwitcher,
    AdwViewSwitcherBar,
    AdwInlineViewSwitcher,
    AdwViewSwitcherSidebar,
    Dir,
  ],
  template: `
    <div [dir]="dir()">
      <adw-view-switcher [stack]="stack" policy="wide" aria-label="Wide" />
      <adw-view-stack #stack [(activePage)]="view">
        <adw-view-stack-page name="summary" title="Summary" iconName="go-home-symbolic">Summary page</adw-view-stack-page>
        <adw-view-stack-page name="results" title="Results" iconName="beaker-symbolic" [badgeNumber]="badge()">
          <ng-template adwViewStackPageContent><span class="lazy">Results page</span></ng-template>
        </adw-view-stack-page>
        <adw-view-stack-page name="hidden" title="Hidden" [visible]="false">Hidden page</adw-view-stack-page>
        <adw-view-stack-page name="messages" title="Messages" iconName="mail-unread-symbolic" needsAttention
                             startsSection sectionTitle="Inbox">Messages page</adw-view-stack-page>
      </adw-view-stack>
      <adw-view-switcher-bar [stack]="stack" [revealed]="reveal()" aria-label="Bar" />
      <adw-inline-view-switcher [stack]="stack" [displayMode]="mode()" aria-label="Inline" />
      <adw-view-switcher-sidebar [stack]="stack" aria-label="Sidebar" />
    </div>
  `,
})
class Host {
  readonly view = signal<string | null>(null);
  readonly badge = signal(3);
  readonly reveal = signal(false);
  readonly dir = signal<'ltr' | 'rtl'>('ltr');
  readonly mode = signal<'labels' | 'icons' | 'both'>('labels');
}

describe('AdwViewStack and switchers', () => {
  function setup() {
    const fixture = TestBed.createComponent(Host);
    fixture.detectChanges();
    const loader = TestbedHarnessEnvironment.loader(fixture);
    const el = fixture.nativeElement as HTMLElement;
    return {
      fixture,
      el,
      host: fixture.componentInstance,
      stack: () => loader.getHarness(AdwViewStackHarness),
      switcher: (label: string) => loader.getHarness(AdwViewSwitcherHarness.with({ label })),
      sidebar: async () => (await loader.getHarness(AdwViewSwitcherSidebarHarness)).getSidebar(),
    };
  }

  it('shows the first visible page by default; pages are tab panels', async () => {
    const { el, stack } = setup();
    const s = await stack();
    expect(await s.getVisiblePageTitle()).toBe('Summary');
    const pages = el.querySelectorAll('.adw-view-stack-page');
    expect([...pages].map((p) => p.getAttribute('role'))).toEqual(['tabpanel', 'tabpanel', 'tabpanel', 'tabpanel']);
    // Lazy content does not exist until its page is shown.
    expect(el.querySelector('.lazy')).toBeNull();
  });

  it('switches pages from a view switcher (tabs) and keeps lazy content', async () => {
    const { el, host, stack, switcher } = setup();
    const wide = await switcher('Wide');
    expect(await wide.getPolicy()).toBe('wide');
    const tabs = await wide.getTabs();
    expect(await Promise.all(tabs.map((t) => t.getLabel()))).toEqual(['Summary', 'Results', 'Messages']);
    expect(el.querySelector('.adw-view-switcher')!.getAttribute('role')).toBe('tablist');
    await wide.select('Results');
    expect(host.view()).toBe('results');
    expect(await (await stack()).getVisiblePageText()).toContain('Results page');
    const resultsTab = el.querySelector('.adw-view-switcher [aria-selected="true"]')!;
    expect(resultsTab.getAttribute('aria-controls')).toBe(el.querySelectorAll('.adw-view-stack-page')[1]!.id);
    await wide.select('Summary');
    expect(el.querySelector('.lazy')).not.toBeNull();
    expect(el.querySelector<HTMLElement>('.lazy')!.closest<HTMLElement>('.adw-view-stack-page')!.hidden).toBe(true);
  });

  it('is homogeneous by default; hidden pages stay out of reach (inert)', async () => {
    const { el, stack } = setup();
    const s = await stack();
    expect(await s.isHhomogeneous()).toBe(true);
    expect(await s.isVhomogeneous()).toBe(true);
    const pages = [...el.querySelectorAll<HTMLElement>('.adw-view-stack-page')];
    expect(pages.map((p) => p.hidden)).toEqual([false, true, true, true]);
    expect(pages.map((p) => p.hasAttribute('inert'))).toEqual([false, true, true, true]);
    // Pages with visible false never count for the size.
    expect(pages.map((p) => p.getAttribute('data-ac-visible'))).toEqual([null, null, 'false', null]);
  });

  it('follows activePage', async () => {
    const { fixture, host, switcher } = setup();
    host.view.set('messages');
    fixture.detectChanges();
    expect(await (await switcher('Wide')).getSelectedLabel()).toBe('Messages');
    expect(await (await switcher('Inline')).getSelectedLabel()).toBe('Messages');
  });

  it('moves with the arrow keys, Home and End (APG Tabs), mirrored in RTL', async () => {
    const { fixture, host, switcher } = setup();
    const wide = await switcher('Wide');
    let [first] = await wide.getTabs();
    expect(await first!.isTabStop()).toBe(true);
    await first!.focus();
    await first!.press('right');
    expect(host.view()).toBe('results');
    expect(await (await wide.getTabs({ label: 'Results' }))[0]!.isFocused()).toBe(true);
    await (await wide.getTabs({ label: 'Results' }))[0]!.press('end');
    expect(host.view()).toBe('messages');
    await (await wide.getTabs({ label: 'Messages' }))[0]!.press('right');
    expect(host.view()).toBe('summary'); // wraps
    host.dir.set('rtl');
    fixture.detectChanges();
    [first] = await wide.getTabs();
    await first!.press('left');
    expect(host.view()).toBe('results');
  });

  it('shows badges and describes them', async () => {
    const { fixture, host, switcher } = setup();
    const wide = await switcher('Wide');
    const [, results, messages] = await wide.getTabs();
    expect(await results!.getBadge()).toBe('3');
    expect(await results!.getDescription()).toBe('Has a badge: 3.');
    expect(await messages!.getBadge()).toBe('');
    expect(await messages!.getDescription()).toBe('Attention requested.');
    host.badge.set(1200);
    fixture.detectChanges();
    expect(await results!.getBadge()).toBe('999+');
    expect(await results!.getDescription()).toBe('Has a badge: more than 999.');
    expect(badgeLabel(0)).toBe('');
  });

  it('reveals the bar only when asked and with two or more pages', async () => {
    const { fixture, host } = setup();
    const bar = await TestbedHarnessEnvironment.loader(fixture).getHarness(AdwViewSwitcherBarHarness);
    expect(await bar.isRevealed()).toBe(false);
    host.reveal.set(true);
    fixture.detectChanges();
    expect(await bar.isRevealed()).toBe(true);
    const switcher = await bar.getSwitcher();
    expect(await switcher.getPolicy()).toBe('narrow');
    expect(await (await switcher.host()).getAttribute('aria-label')).toBe('Bar');
  });

  it('names icon-only inline toggles by their title', async () => {
    const { fixture, host, switcher } = setup();
    host.mode.set('icons');
    fixture.detectChanges();
    const inline = await switcher('Inline');
    const tabs = await inline.getTabs();
    // The visible badge is part of the name (WCAG 2.5.3).
    expect(await Promise.all(tabs.map((t) => t.getLabel()))).toEqual(['Summary', 'Results 3', 'Messages']);
    await inline.select('Messages');
    expect(host.view()).toBe('messages');
  });

  it('switches from the view switcher sidebar, with sections', async () => {
    const { host, sidebar } = setup();
    const s = await sidebar();
    expect(await s.getSectionTitles()).toEqual(['Inbox']);
    expect(await s.getSelectedTitle()).toBe('Summary');
    await s.activate('Results');
    expect(host.view()).toBe('results');
  });
});

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [AdwViewStack, AdwViewStackPage, AdwViewSwitcher],
  template: `
    <adw-view-switcher [stack]="stack" aria-label="Routed" />
    <adw-view-stack #stack>
      <adw-view-stack-page name="a" title="Alpha" link="/a">A</adw-view-stack-page>
      <adw-view-stack-page name="b" title="Beta" [link]="['/b']">B</adw-view-stack-page>
    </adw-view-stack>
  `,
})
class Routed {}

@Component({ template: '' })
class Empty {}

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [AdwViewStack, AdwViewStackPage],
  template: `
    <adw-view-stack [hhomogeneous]="h()" [vhomogeneous]="v()">
      <adw-view-stack-page name="a" title="Alpha">A</adw-view-stack-page>
    </adw-view-stack>
  `,
})
class Homogeneous {
  readonly h = signal(false);
  readonly v = signal(true);
}

describe('AdwViewStack homogeneity', () => {
  it('sets hhomogeneous and vhomogeneous independently', async () => {
    const fixture = TestBed.createComponent(Homogeneous);
    fixture.detectChanges();
    const s = await TestbedHarnessEnvironment.loader(fixture).getHarness(AdwViewStackHarness);
    expect(await s.isHhomogeneous()).toBe(false);
    expect(await s.isVhomogeneous()).toBe(true);
    fixture.componentInstance.h.set(true);
    fixture.componentInstance.v.set(false);
    fixture.detectChanges();
    expect(await s.isHhomogeneous()).toBe(true);
    expect(await s.isVhomogeneous()).toBe(false);
  });
});

describe('AdwViewStack with the router', () => {
  it('follows the active route and navigates when switching', async () => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([
          { path: 'a', component: Empty },
          { path: 'b', component: Empty },
        ]),
      ],
    });
    const router = await RouterTestingHarness.create('/b');
    const fixture = TestBed.createComponent(Routed);
    fixture.detectChanges();
    await fixture.whenStable();
    const loader = TestbedHarnessEnvironment.loader(fixture);
    const switcher = await loader.getHarness(AdwViewSwitcherHarness);
    expect(await switcher.getSelectedLabel()).toBe('Beta');
    await switcher.select('Alpha');
    await fixture.whenStable();
    expect(router.routeNativeElement).toBeTruthy();
    expect(TestBed.inject(Router).url).toBe('/a');
    expect(await switcher.getSelectedLabel()).toBe('Alpha');
  });
});

@Component({ template: 'Routed results' })
class ResultsRoute {}

/** Decision 0016: pages compose with the app's own routerLink and router-outlet. */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [AdwViewStack, AdwViewStackPage, RouterLink, RouterOutlet],
  template: `
    <a id="to-results" routerLink="/results">Results</a>
    <adw-view-stack #stack>
      <adw-view-stack-page name="summary" title="Summary" link="/summary">Summary</adw-view-stack-page>
      <adw-view-stack-page name="results" title="Results" link="/results"><router-outlet /></adw-view-stack-page>
    </adw-view-stack>
  `,
})
class Outlet {}

describe('AdwViewStack with routerLink and router-outlet', () => {
  it('follows navigation from a routerLink and shows the routed component in the page', async () => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([
          { path: 'summary', component: Empty },
          { path: 'results', component: ResultsRoute },
        ]),
      ],
    });
    await RouterTestingHarness.create('/summary');
    const fixture = TestBed.createComponent(Outlet);
    fixture.detectChanges();
    await fixture.whenStable();
    const loader = TestbedHarnessEnvironment.loader(fixture);
    const stack = await loader.getHarness(AdwViewStackHarness);
    expect(await stack.getVisiblePageTitle()).toBe('Summary');
    (fixture.nativeElement as HTMLElement).querySelector<HTMLAnchorElement>('#to-results')!.click();
    await fixture.whenStable();
    fixture.detectChanges();
    expect(TestBed.inject(Router).url).toBe('/results');
    expect(await stack.getVisiblePageTitle()).toBe('Results');
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Routed results');
  });

  it('needs no router when no page has a link (dormant)', async () => {
    // No provideRouter: touching Router would throw NullInjectorError.
    const fixture = TestBed.createComponent(Routed0);
    fixture.detectChanges();
    await fixture.whenStable();
    const loader = TestbedHarnessEnvironment.loader(fixture);
    const switcher = await loader.getHarness(AdwViewSwitcherHarness);
    await switcher.select('Beta');
    expect(await switcher.getSelectedLabel()).toBe('Beta');
  });
});

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [AdwViewStack, AdwViewStackPage, AdwViewSwitcher],
  template: `
    <adw-view-switcher [stack]="stack" aria-label="Local" />
    <adw-view-stack #stack>
      <adw-view-stack-page name="a" title="Alpha">A</adw-view-stack-page>
      <adw-view-stack-page name="b" title="Beta">B</adw-view-stack-page>
    </adw-view-stack>
  `,
})
class Routed0 {}

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [AdwViewStack, AdwViewStackPage, AdwStackSwitcher],
  template: `
    <adw-stack-switcher [stack]="stack" aria-label="Sections" />
    <adw-view-stack #stack>
      <adw-view-stack-page name="a" title="Alpha">A</adw-view-stack-page>
      <adw-view-stack-page name="b" title="Beta" iconName="mail-unread-symbolic" needsAttention>B</adw-view-stack-page>
      <adw-view-stack-page name="c" title="Gamma">C</adw-view-stack-page>
    </adw-view-stack>
  `,
})
class StackSwitcherHost {}

describe('AdwStackSwitcher', () => {
  it('is a linked tab list of buttons: title or icon (named by the title), dot for needs attention', async () => {
    const fixture = TestBed.createComponent(StackSwitcherHost);
    fixture.detectChanges();
    const loader = TestbedHarnessEnvironment.loader(fixture);
    const switcher = await loader.getHarness(AdwViewSwitcherHarness.with({ label: 'Sections' }));
    const host = (fixture.nativeElement as HTMLElement).querySelector('.adw-stack-switcher')!;
    expect(host.getAttribute('role')).toBe('tablist');
    expect(host.classList).toContain('linked');
    const tabs = await switcher.getTabs();
    expect(await Promise.all(tabs.map((t) => t.getLabel()))).toEqual(['Alpha', 'Beta', 'Gamma']);
    const buttons = host.querySelectorAll('button');
    expect(buttons[0]!.classList).toContain('adw-button');
    expect(buttons[1]!.querySelector('.adw-icon')).not.toBeNull();
    expect(buttons[1]!.classList).toContain('needs-attention');
    expect(await tabs[1]!.getDescription()).not.toBe('');
    expect(await switcher.getSelectedLabel()).toBe('Alpha');
    await tabs[0]!.press('right');
    expect(await switcher.getSelectedLabel()).toBe('Beta');
    expect(await tabs[1]!.isFocused()).toBe(true);
    await switcher.select('Gamma');
    expect(await switcher.getSelectedLabel()).toBe('Gamma');
  });
});
