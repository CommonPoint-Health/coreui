// SPDX-License-Identifier: LGPL-3.0-or-later
import { ChangeDetectionStrategy, Component, TemplateRef, computed, inject, signal, viewChild } from '@angular/core';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { TestBed } from '@angular/core/testing';
import { CPUI_HEADER_BAR_CONTEXT, CpuiHeaderBar, CpuiHeaderBarEnd, CpuiHeaderBarStart, CpuiHeaderBarTitle } from './header-bar';
import { CpuiHeaderBarHarness, CpuiWindowTitleHarness } from './testing/header-bar-harness';
import { CpuiWindowTitle } from './window-title';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CpuiHeaderBar, CpuiHeaderBarStart, CpuiHeaderBarEnd, CpuiHeaderBarTitle, CpuiWindowTitle],
  template: `
    <cpui-header-bar id="plain" [title]="title()" [showTitle]="showTitle()" [centeringPolicy]="policy()">
      <button cpuiHeaderBarStart>Add</button>
      <button cpuiHeaderBarEnd>Menu</button>
    </cpui-header-bar>
    <cpui-header-bar id="window-title">
      <cpui-window-title [title]="wTitle()" subtitle="Ward 4B" [headingLevel]="1" />
    </cpui-header-bar>
    <cpui-header-bar id="custom" title="Hidden">
      <input cpuiHeaderBarTitle aria-label="Search" />
    </cpui-header-bar>
  `,
})
class Host {
  readonly title = signal('Orders');
  readonly showTitle = signal(true);
  readonly policy = signal<'loose' | 'strict'>('loose');
  readonly wTitle = signal('Results');
}

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CpuiHeaderBar],
  providers: [
    {
      provide: CPUI_HEADER_BAR_CONTEXT,
      useFactory: () => {
        const ctx = inject(ContextHost);
        return {
          title: ctx.pageTitle,
          hideDefaultTitle: ctx.hide,
          backButton: ctx.back,
          endTitleButtons: ctx.close,
        };
      },
    },
  ],
  template: `
    <ng-template #back><button class="back">Back</button></ng-template>
    <ng-template #close><button class="close">Close</button></ng-template>
    <cpui-header-bar [showBackButton]="showBack()" />
  `,
})
class ContextHost {
  readonly pageTitle = signal('Patient Summary');
  readonly hide = signal(false);
  readonly showBack = signal(true);
  private readonly backTpl = viewChild<TemplateRef<unknown>>('back');
  private readonly closeTpl = viewChild<TemplateRef<unknown>>('close');
  readonly back = computed(() => this.backTpl() ?? null);
  readonly close = computed(() => this.closeTpl() ?? null);
}


describe('CpuiHeaderBar', () => {
  it('shows the title between the start and end content, and is named by it', async () => {
    const fixture = TestBed.createComponent(Host);
    fixture.detectChanges();
    const loader = TestbedHarnessEnvironment.loader(fixture);
    const bar = await loader.getHarness(CpuiHeaderBarHarness.with({ selector: '#plain' }));
    expect(await bar.getTitle()).toBe('Orders');
    expect(await bar.getAccessibleName()).toBe('Orders');
    expect(await (await bar.host()).getAttribute('role')).toBe('group');
    expect(await Promise.all((await bar.getStartItems()).map((e) => e.text()))).toEqual(['Add']);
    expect(await Promise.all((await bar.getEndItems()).map((e) => e.text()))).toEqual(['Menu']);
    fixture.componentInstance.showTitle.set(false);
    expect(await bar.getTitle()).toBe('');
    expect(await bar.getAccessibleName()).toBeNull();
  });

  it('switches to strict centring', async () => {
    const fixture = TestBed.createComponent(Host);
    fixture.detectChanges();
    const loader = TestbedHarnessEnvironment.loader(fixture);
    const bar = await loader.getHarness(CpuiHeaderBarHarness.with({ selector: '#plain' }));
    expect(await bar.getCenteringPolicy()).toBe('loose');
    fixture.componentInstance.policy.set('strict');
    expect(await bar.getCenteringPolicy()).toBe('strict');
  });

  it('uses a window title as the title widget', async () => {
    const fixture = TestBed.createComponent(Host);
    fixture.detectChanges();
    const loader = TestbedHarnessEnvironment.loader(fixture);
    const bar = await loader.getHarness(CpuiHeaderBarHarness.with({ selector: '#window-title' }));
    const title = (await bar.getWindowTitle())!;
    expect(await title.getTitle()).toBe('Results');
    expect(await title.getSubtitle()).toBe('Ward 4B');
    expect(await bar.getAccessibleName()).toBe('Results');
    const heading = fixture.nativeElement.querySelector('#window-title .title') as HTMLElement;
    expect(heading.getAttribute('role')).toBe('heading');
    expect(heading.getAttribute('aria-level')).toBe('1');
    fixture.componentInstance.wTitle.set('');
    expect(await title.getTitle()).toBe('');
    expect(await bar.getAccessibleName()).toBeNull();
  });

  it('replaces the default title with a custom title widget', async () => {
    const fixture = TestBed.createComponent(Host);
    fixture.detectChanges();
    const el = fixture.nativeElement.querySelector('#custom') as HTMLElement;
    expect(el.querySelector('.center > input')).not.toBeNull();
    expect(el.querySelector('.center > .title')).toBeNull();
    expect(el.getAttribute('aria-labelledby')).toBeNull();
  });

  it('takes the title, back button and title buttons from its container', async () => {
    const fixture = TestBed.createComponent(ContextHost);
    fixture.detectChanges();
    const loader = TestbedHarnessEnvironment.loader(fixture);
    const bar = await loader.getHarness(CpuiHeaderBarHarness);
    expect(await bar.getTitle()).toBe('Patient Summary');
    expect(await Promise.all((await bar.getStartItems()).map((e) => e.text()))).toEqual(['Back']);
    expect(await Promise.all((await bar.getEndItems()).map((e) => e.text()))).toEqual(['Close']);
    fixture.componentInstance.showBack.set(false);
    expect(await bar.getStartItems()).toEqual([]);
    fixture.componentInstance.hide.set(true);
    expect(await bar.getTitle()).toBe('');
  });

  it('window title harness filters by title', async () => {
    const fixture = TestBed.createComponent(Host);
    fixture.detectChanges();
    const loader = TestbedHarnessEnvironment.loader(fixture);
    expect(await loader.getAllHarnesses(CpuiWindowTitleHarness.with({ title: 'Results' }))).toHaveLength(1);
  });
});
