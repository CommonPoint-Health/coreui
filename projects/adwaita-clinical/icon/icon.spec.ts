// SPDX-License-Identifier: LGPL-3.0-or-later
import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { AdwIcon, iconLayers } from './icon';
import { ICON_GLYPHS, ICON_RTL, IconName } from './icons.generated';
import { AdwIconHarness } from './testing/icon-harness';

@Component({
  imports: [AdwIcon],
  template: `
    <adw-icon name="edit-copy-symbolic" />
    <adw-icon [name]="name()" [label]="label()" />
  `,
})
class Host {
  readonly name = signal<IconName>('battery-level-10-charging-symbolic');
  readonly label = signal<string | undefined>('Battery charging');
}

describe('AdwIcon', () => {
  it('is decorative without a label and an img with one', async () => {
    const fixture = TestBed.createComponent(Host);
    const loader = TestbedHarnessEnvironment.loader(fixture);
    const plain = await loader.getHarness(AdwIconHarness.with({ name: 'edit-copy-symbolic' }));
    expect(await plain.isDecorative()).toBe(true);
    expect(await plain.getLabel()).toBeNull();
    expect(await (await plain.host()).getAttribute('role')).toBeNull();

    const labelled = await loader.getHarness(AdwIconHarness.with({ label: 'Battery charging' }));
    expect(await labelled.isDecorative()).toBe(false);
    expect(await (await labelled.host()).getAttribute('role')).toBe('img');

    fixture.componentInstance.label.set(undefined);
    expect(await labelled.isDecorative()).toBe(true);
  });

  it('stacks one glyph per colour part', async () => {
    const fixture = TestBed.createComponent(Host);
    const loader = TestbedHarnessEnvironment.loader(fixture);
    const icon = await loader.getHarness(AdwIconHarness.with({ label: 'Battery charging' }));
    const parts = await icon.getParts();
    expect(parts[0]).toBe('foreground');
    expect(parts.length).toBe(iconLayers('battery-level-10-charging-symbolic').length);
    expect(parts.length).toBeGreaterThan(1);
  });

  it('renders the -rtl variant for right-to-left content', async () => {
    const fixture = TestBed.createComponent(Host);
    fixture.componentInstance.name.set('go-previous-symbolic');
    const loader = TestbedHarnessEnvironment.loader(fixture);
    const icon = await loader.getHarness(AdwIconHarness.with({ name: 'go-previous-symbolic' }));
    expect(ICON_RTL['go-previous-symbolic']).toBe('go-previous-symbolic-rtl');
    const el = fixture.nativeElement.querySelectorAll('adw-icon')[1] as HTMLElement;
    const ltr = el.querySelector('[data-dir="ltr"]')!.textContent;
    const rtl = el.querySelector('[data-dir="rtl"]')!.textContent;
    expect(ltr).toBe(iconLayers('go-previous-symbolic')[0]!.char);
    expect(rtl).toBe(iconLayers('go-previous-symbolic-rtl')[0]!.char);
    expect(await icon.getParts('rtl')).toEqual(['foreground']);
  });

  it('decodes glyph data for every icon', () => {
    const chars = new Set<string>();
    for (const name of Object.keys(ICON_GLYPHS) as IconName[]) {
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
