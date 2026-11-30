// SPDX-License-Identifier: LGPL-3.0-or-later
import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { Dir } from '@angular/cdk/bidi';
import { TestKey } from '@angular/cdk/testing';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { TestBed } from '@angular/core/testing';
import { AccentService, DensityService, FontService, provideCommonPointHealthCoreUI, ThemeService } from 'commonpoint-health-coreui';
import { CpuiPreferencesPage } from 'commonpoint-health-coreui/preferences';
import { CpuiAppearanceSettings, type AppearanceSetting } from './appearance-settings';
import { CpuiAppearanceSettingsHarness } from './testing/appearance-settings-harness';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CpuiAppearanceSettings, CpuiPreferencesPage],
  template: `
    <cpui-preferences-page title="Preferences">
      <cpui-appearance-settings [rows]="rows()" [accents]="accents()" [documentFontName]="fontName()" description="For this device" />
    </cpui-preferences-page>
  `,
})
class Host {
  readonly rows = signal<readonly AppearanceSetting[]>(['color-scheme', 'contrast', 'accent', 'density', 'font']);
  readonly accents = signal<readonly string[] | null>(null);
  readonly fontName = signal('Adwaita Sans');
}

const html = () => document.documentElement;

describe('CpuiAppearanceSettings', () => {
  afterEach(() => {
    for (const a of ['data-cpui-color-scheme', 'data-cpui-contrast', 'data-cpui-density', 'data-cpui-font']) html().removeAttribute(a);
    html().removeAttribute('style');
    localStorage.clear();
    document.querySelector('.cdk-overlay-container')?.replaceChildren();
    vi.restoreAllMocks();
  });

  async function setup() {
    vi.spyOn(window.CSS, 'supports').mockReturnValue(false);
    TestBed.configureTestingModule({ providers: [provideCommonPointHealthCoreUI()] });
    const fixture = TestBed.createComponent(Host);
    await fixture.whenStable();
    const loader = TestbedHarnessEnvironment.loader(fixture);
    const settings = await loader.getHarness(CpuiAppearanceSettingsHarness);
    return { fixture, host: fixture.componentInstance, settings };
  }

  it('is a titled preferences group with every row by default', async () => {
    const { fixture, settings } = await setup();
    expect(await settings.getTitle()).toBe('Appearance');
    expect(await settings.getRows()).toEqual(['color-scheme', 'contrast', 'accent', 'density', 'font']);
    const group = (fixture.nativeElement as HTMLElement).querySelector('.cpui-preferences-group')!;
    expect(group.getAttribute('role')).toBe('group');
    const title = (fixture.nativeElement as HTMLElement).querySelector(`#${group.getAttribute('aria-labelledby')}`);
    expect(title?.textContent?.trim()).toBe('Appearance');
  });

  it('shows the chosen rows in the given order', async () => {
    const { fixture, host, settings } = await setup();
    host.rows.set(['font', 'color-scheme']);
    await fixture.whenStable();
    expect(await settings.getRows()).toEqual(['font', 'color-scheme']);
    expect(await settings.getContrastRow()).toBeNull();
    await expect(settings.isHighContrast()).rejects.toThrow('not shown');
  });

  it('sets and saves the colour scheme', async () => {
    const { fixture, settings } = await setup();
    const theme = TestBed.inject(ThemeService);
    expect(await settings.getColorScheme()).toBe('System');
    const toggles = (await settings.getColorSchemeToggles())!;
    expect(await (await toggles.host()).getAttribute('aria-label')).toBe('Style');

    await settings.selectColorScheme('Dark');
    await fixture.whenStable();
    expect(theme.colorScheme()).toBe('dark');
    expect(html().getAttribute('data-cpui-color-scheme')).toBe('dark');
    expect(localStorage.getItem('commonpoint-health-coreui.color-scheme')).toBe('dark');

    theme.colorScheme.set('prefer-dark'); // follows the system too
    await fixture.whenStable();
    expect(await settings.getColorScheme()).toBe('System');
  });

  it('switches high contrast on and back to the system', async () => {
    const { fixture, settings } = await setup();
    const theme = TestBed.inject(ThemeService);
    expect(await settings.isHighContrast()).toBe(false);
    await settings.toggleHighContrast();
    await fixture.whenStable();
    expect(theme.contrast()).toBe('more');
    expect(html().getAttribute('data-cpui-contrast')).toBe('more');
    await settings.toggleHighContrast();
    await fixture.whenStable();
    expect(theme.contrast()).toBe('system');
    expect(localStorage.getItem('commonpoint-health-coreui.contrast')).toBe('system');
  });

  it('sets density on the scale and font through the combo row', async () => {
    const { fixture, settings } = await setup();
    expect(await settings.getDensity()).toBe(0);
    expect(await settings.getDensityText()).toBe('Regular, 0');
    expect(await settings.getFont()).toBe('Adwaita Sans');
    await settings.setDensity(50);
    await settings.selectFont('OpenDyslexic');
    await fixture.whenStable();
    expect(TestBed.inject(DensityService).density()).toBe('compact');
    expect(TestBed.inject(FontService).font()).toBe('opendyslexic');
    expect(html().getAttribute('data-cpui-density')).toBe('compact');
    expect(html().getAttribute('data-cpui-font')).toBe('opendyslexic');
    expect(localStorage.getItem('commonpoint-health-coreui.density')).toBe('compact');
    await settings.setDensity(85);
    await fixture.whenStable();
    expect(TestBed.inject(DensityService).level()).toBe(85);
    expect(await settings.getDensityText()).toBe('Dense, 85');
    expect(localStorage.getItem('commonpoint-health-coreui.density')).toBe('85');
  });

  it('names the brand typeface as the default document font', async () => {
    const { fixture, host, settings } = await setup();
    host.fontName.set('Acme Sans');
    await fixture.whenStable();
    expect(await settings.getFont()).toBe('Acme Sans');
    await settings.selectFont('OpenDyslexic');
    await settings.selectFont('Acme Sans');
    await fixture.whenStable();
    expect(TestBed.inject(FontService).font()).toBe('adwaita');
  });

  it('offers the accent presets as a radio group with the default checked', async () => {
    const { fixture, host, settings } = await setup();
    expect(await settings.getAccentLabels()).toEqual([
      'Blue', 'Teal', 'Green', 'Yellow', 'Orange', 'Red', 'Pink', 'Purple', 'Slate',
    ]);
    expect(await settings.getAccent()).toBe('Blue');
    expect(await settings.getAccentTabStop()).toBe('Blue');
    const group = (fixture.nativeElement as HTMLElement).querySelector('.accent-swatches')!;
    expect(group.getAttribute('role')).toBe('radiogroup');
    expect(group.getAttribute('aria-label')).toBe('Accent Color');

    await settings.selectAccent('Purple');
    expect(TestBed.inject(AccentService).accent()).toBe('purple');
    expect(html().style.getPropertyValue('--accent-bg-color')).toBe('var(--accent-purple)');
    expect(localStorage.getItem('commonpoint-health-coreui.accent')).toBe('purple');
    expect(await settings.getAccent()).toBe('Purple');

    host.accents.set(['red', 'green', 'unknown']);
    await fixture.whenStable();
    expect(await settings.getAccentLabels()).toEqual(['Red', 'Green']);
    expect(await settings.getAccent()).toBeNull();
    expect(await settings.getAccentTabStop()).toBe('Red');
  });

  it('moves and selects with the arrow keys, mirrored in RTL', async () => {
    const { fixture, settings } = await setup();
    await settings.focusAccent('Blue');
    await settings.pressAccentKey(TestKey.RIGHT_ARROW);
    expect(await settings.getAccent()).toBe('Teal');
    await settings.pressAccentKey(TestKey.LEFT_ARROW);
    await settings.pressAccentKey(TestKey.LEFT_ARROW);
    expect(await settings.getAccent()).toBe('Slate'); // wraps
    await settings.pressAccentKey(TestKey.HOME);
    expect(await settings.getAccent()).toBe('Blue');
    await settings.pressAccentKey(TestKey.END);
    expect(await settings.getAccent()).toBe('Slate');
    await settings.pressAccentKey(TestKey.UP_ARROW);
    expect(await settings.getAccent()).toBe('Purple');
    expect(document.activeElement?.getAttribute('aria-label')).toBe('Purple');
    expect(await settings.getAccentTabStop()).toBe('Purple');
    fixture.destroy();
  });

  it('offers System as an accent where the browser reports AccentColor', async () => {
    vi.spyOn(window.CSS, 'supports').mockImplementation((p: string, v?: string) => p === 'color' && v === 'AccentColor');
    TestBed.configureTestingModule({ providers: [provideCommonPointHealthCoreUI()] });
    const fixture = TestBed.createComponent(Host);
    await fixture.whenStable();
    const settings = await TestbedHarnessEnvironment.loader(fixture).getHarness(CpuiAppearanceSettingsHarness);
    expect((await settings.getAccentLabels())[0]).toBe('System');
    await settings.selectAccent('System');
    expect(TestBed.inject(AccentService).accent()).toBe('system');
    expect(await settings.getAccent()).toBe('System');
  });
});

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CpuiAppearanceSettings, Dir],
  template: `<div dir="rtl"><cpui-appearance-settings [rows]="['accent']" title="" /></div>`,
})
class RtlHost {}

describe('CpuiAppearanceSettings in right-to-left text', () => {
  afterEach(() => {
    html().removeAttribute('style');
    localStorage.clear();
  });

  it('mirrors the left and right arrows', async () => {
    TestBed.configureTestingModule({});
    const fixture = TestBed.createComponent(RtlHost);
    await fixture.whenStable();
    const settings = await TestbedHarnessEnvironment.loader(fixture).getHarness(CpuiAppearanceSettingsHarness);
    expect(await settings.getRows()).toEqual(['accent']);
    await settings.focusAccent('Teal');
    await settings.pressAccentKey(TestKey.LEFT_ARROW);
    expect(await settings.getAccent()).toBe('Green');
    await settings.pressAccentKey(TestKey.RIGHT_ARROW);
    expect(await settings.getAccent()).toBe('Teal');
  });
});
