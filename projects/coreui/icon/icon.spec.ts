// SPDX-License-Identifier: LGPL-3.0-or-later
import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { CpuiIcon, iconLayers } from './icon';
import { ICON_ALIASES, ICON_GLYPHS, ICON_RTL, ICON_SIZES, IconName } from './icons.generated';
import { CpuiIconHarness } from './testing/icon-harness';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CpuiIcon],
  template: `
    <cpui-icon name="edit-copy-symbolic" />
    <cpui-icon [name]="name()" [label]="label()" />
  `,
})
class Host {
  readonly name = signal<IconName>('battery-10-ch-symbolic');
  readonly label = signal<string | undefined>('Battery charging');
}

describe('CpuiIcon', () => {
  it('is decorative without a label and an img with one', async () => {
    const fixture = TestBed.createComponent(Host);
    const loader = TestbedHarnessEnvironment.loader(fixture);
    const plain = await loader.getHarness(CpuiIconHarness.with({ name: 'edit-copy-symbolic' }));
    expect(await plain.isDecorative()).toBe(true);
    expect(await plain.getLabel()).toBeNull();
    expect(await (await plain.host()).getAttribute('role')).toBeNull();

    const labelled = await loader.getHarness(CpuiIconHarness.with({ label: 'Battery charging' }));
    expect(await labelled.isDecorative()).toBe(false);
    expect(await (await labelled.host()).getAttribute('role')).toBe('img');

    fixture.componentInstance.label.set(undefined);
    expect(await labelled.isDecorative()).toBe(true);
  });

  it('stacks one glyph per colour part', async () => {
    const fixture = TestBed.createComponent(Host);
    const loader = TestbedHarnessEnvironment.loader(fixture);
    const icon = await loader.getHarness(CpuiIconHarness.with({ label: 'Battery charging' }));
    const parts = await icon.getParts();
    expect(parts[0]).toBe('foreground');
    expect(parts.length).toBe(iconLayers('battery-10-ch-symbolic').length);
    expect(parts.length).toBeGreaterThan(1);
  });

  it('renders the -rtl variant for right-to-left content', async () => {
    const fixture = TestBed.createComponent(Host);
    fixture.componentInstance.name.set('go-previous-symbolic');
    const loader = TestbedHarnessEnvironment.loader(fixture);
    const icon = await loader.getHarness(CpuiIconHarness.with({ name: 'go-previous-symbolic' }));
    // The set has no go-previous RTL glyph; GTK's mapping draws go-next.
    expect(ICON_RTL['go-previous-symbolic']).toBe('go-previous-rtl-symbolic');
    expect(ICON_ALIASES['go-previous-rtl-symbolic']).toBe('go-next-symbolic');
    const el = fixture.nativeElement.querySelectorAll('cpui-icon')[1] as HTMLElement;
    const ltr = el.querySelector('[data-cpui-dir="ltr"]')!.textContent;
    const rtl = el.querySelector('[data-cpui-dir="rtl"]')!.textContent;
    expect(ltr).toBe(iconLayers('go-previous-symbolic')[0]!.char);
    expect(rtl).toBe(iconLayers('go-next-symbolic')[0]!.char);
    expect(await icon.getParts('rtl')).toEqual(['foreground']);
  });

  it('draws upstream GTK / libadwaita names with the aliased icon', () => {
    const fixture = TestBed.createComponent(Host);
    fixture.componentInstance.name.set('window-close-symbolic');
    fixture.detectChanges();
    const el = fixture.nativeElement.querySelectorAll('cpui-icon')[1] as HTMLElement;
    expect(ICON_ALIASES['window-close-symbolic']).toBe('cross-symbolic');
    expect(el.getAttribute('data-cpui-icon')).toBe('window-close-symbolic');
    expect(el.textContent).toBe(iconLayers('cross-symbolic').map((l) => l.char).join(''));
  });

  it('keeps the opacity of dimmed parts', () => {
    const layers = iconLayers('sonar-symbolic');
    expect(layers[0]!.opacity).toBe(1);
    expect(layers.some((l) => l.part === 'foreground' && l.opacity < 1)).toBe(true);
  });

  it('records icons drawn for 32 px', () => {
    expect(ICON_SIZES['pharmacy-verification-symbolic']).toBe(32);
    expect(ICON_SIZES['allergy-symbolic']).toBeUndefined();
  });

  it('decodes glyph data for every icon', () => {
    const chars = new Set<string>();
    for (const name of Object.keys(ICON_GLYPHS) as IconName[]) {
      if (ICON_ALIASES[name]) continue; // shares its target's glyphs
      const layers = iconLayers(name);
      expect(layers.length).toBeGreaterThan(0);
      for (const l of layers) {
        const cp = l.char.codePointAt(0)!;
        expect(cp >= 0xe000 && cp <= 0xf8ff).toBe(true);
        expect(chars.has(l.char)).toBe(false);
        chars.add(l.char);
        expect(l.opacity > 0 && l.opacity <= 1).toBe(true);
      }
    }
  });
});
