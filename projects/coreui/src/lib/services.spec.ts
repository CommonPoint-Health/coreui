// SPDX-License-Identifier: LGPL-3.0-or-later
import { ApplicationInitStatus, Component, DOCUMENT, Injectable, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { AccentService } from './accent';
import { CpuiBreakpoint, BreakpointService } from './breakpoint';
import {
  CPUI_BREAKPOINTS,
  BreakpointConditionError,
  breakpointConditionToMediaQuery,
  evaluateBreakpointCondition,
  parseBreakpointCondition,
} from './breakpoint-condition';
import { provideCommonPointHealthCoreUI } from './config';
import { DensityService, nearestDensity } from './density';
import { FontService } from './font';
import {
  ACCENT_STORAGE,
  DENSITY_STORAGE,
  LocalPreferenceStorage,
  PreferenceStorage,
  THEME_STORAGE,
} from './preference-storage';
import { ThemeService } from './theme';
import { FakeMediaMatcher, provideFakeMedia } from './testing-media';

// CDK's BreakpointObserver debounces media changes by a macrotask.
const settle = () => new Promise((r) => setTimeout(r, 0));
const html = () => TestBed.inject(DOCUMENT).documentElement;

afterEach(() => {
  const root = document.documentElement;
  for (const a of ['data-cpui-color-scheme', 'data-cpui-contrast', 'data-cpui-density', 'data-cpui-font']) root.removeAttribute(a);
  root.removeAttribute('style');
  localStorage.clear();
  vi.restoreAllMocks();
});

describe('ThemeService', () => {
  it('follows the system until pinned, and sets the attributes', async () => {
    const media = new FakeMediaMatcher();
    TestBed.configureTestingModule({ providers: [provideFakeMedia(media)] });
    const theme = TestBed.inject(ThemeService);
    TestBed.tick();
    expect(theme.dark()).toBe(false);
    expect(html().hasAttribute('data-cpui-color-scheme')).toBe(false);

    media.set('(prefers-color-scheme: dark)', true);
    await settle();
    expect(theme.dark()).toBe(true);

    theme.setColorScheme('light');
    TestBed.tick();
    expect(theme.dark()).toBe(false);
    expect(html().getAttribute('data-cpui-color-scheme')).toBe('light');

    theme.setContrast('more');
    TestBed.tick();
    expect(theme.highContrast()).toBe(true);
    expect(html().getAttribute('data-cpui-contrast')).toBe('more');

    theme.setColorScheme('system');
    TestBed.tick();
    expect(html().hasAttribute('data-cpui-color-scheme')).toBe(false);
  });

  it('follows prefer-light / prefer-dark like CpuiStyleManager', async () => {
    const media = new FakeMediaMatcher();
    TestBed.configureTestingModule({ providers: [provideFakeMedia(media)] });
    const theme = TestBed.inject(ThemeService);
    theme.setColorScheme('prefer-dark');
    TestBed.tick();
    // No system preference: prefer-dark is dark and pins it, since the CSS would fall back to light.
    expect(theme.systemColorScheme()).toBe('none');
    expect(theme.dark()).toBe(true);
    expect(html().getAttribute('data-cpui-color-scheme')).toBe('dark');

    media.set('(prefers-color-scheme: light)', true);
    await settle();
    TestBed.tick();
    expect(theme.systemColorScheme()).toBe('light');
    expect(theme.dark()).toBe(false);
    expect(html().hasAttribute('data-cpui-color-scheme')).toBe(false);

    theme.setColorScheme('prefer-light');
    media.set('(prefers-color-scheme: light)', false);
    await settle();
    TestBed.tick();
    expect(theme.dark()).toBe(false);
    expect(html().hasAttribute('data-cpui-color-scheme')).toBe(false);

    media.set('(prefers-color-scheme: dark)', true);
    await settle();
    expect(theme.dark()).toBe(true);
  });

  it('follows prefers-contrast live and saves the choices', async () => {
    const media = new FakeMediaMatcher();
    TestBed.configureTestingModule({ providers: [provideFakeMedia(media)] });
    const theme = TestBed.inject(ThemeService);
    expect(theme.highContrast()).toBe(false);
    media.set('(prefers-contrast: more)', true);
    await settle();
    expect(theme.systemHighContrast()).toBe(true);
    expect(theme.highContrast()).toBe(true);

    await theme.setContrast('normal');
    await theme.setColorScheme('dark');
    expect(theme.highContrast()).toBe(false);
    expect(localStorage.getItem('commonpoint-health-coreui.contrast')).toBe('normal');
    expect(localStorage.getItem('commonpoint-health-coreui.color-scheme')).toBe('dark');
  });

  it('restores saved choices over the app default, ignoring invalid ones', async () => {
    localStorage.setItem('commonpoint-health-coreui.color-scheme', 'prefer-dark');
    localStorage.setItem('commonpoint-health-coreui.contrast', 'extreme');
    TestBed.configureTestingModule({
      providers: [provideCommonPointHealthCoreUI({ theme: { colorScheme: 'light', contrast: 'more' } })],
    });
    await TestBed.inject(ApplicationInitStatus).donePromise;
    const theme = TestBed.inject(ThemeService);
    expect(theme.colorScheme()).toBe('prefer-dark');
    expect(theme.contrast()).toBe('more');
    // The app default is not saved as the user's choice.
    expect(localStorage.getItem('commonpoint-health-coreui.contrast')).toBe('extreme');
  });

  it('uses a custom theme storage', async () => {
    const saved = new Map<string, string>();
    @Injectable()
    class MemoryStorage implements PreferenceStorage {
      get(key: string) {
        return saved.get(key) ?? null;
      }
      set(key: string, value: string) {
        saved.set(key, value);
      }
    }
    TestBed.configureTestingModule({ providers: [provideCommonPointHealthCoreUI({ theme: { storage: MemoryStorage } })] });
    await TestBed.inject(ApplicationInitStatus).donePromise;
    expect(TestBed.inject(THEME_STORAGE)).toBeInstanceOf(MemoryStorage);
    await TestBed.inject(ThemeService).setColorScheme('dark');
    expect(saved.get('color-scheme')).toBe('dark');
    expect(localStorage.getItem('commonpoint-health-coreui.color-scheme')).toBeNull();
  });
});

describe('AccentService', () => {
  it('switches to presets and AA-adjusts custom colours', () => {
    const accent = TestBed.inject(AccentService);
    accent.setAccent('teal');
    expect(html().style.getPropertyValue('--accent-bg-color')).toBe('var(--accent-teal)');
    expect(html().style.getPropertyValue('--accent-fg-color')).toBe('var(--accent-teal-fg)');

    accent.setAccent('#3584e4'); // GNOME blue as a custom colour → same AA fill as the preset
    expect(html().style.getPropertyValue('--accent-bg-color')).toBe('#2576d5');
    expect(html().style.getPropertyValue('--accent-fg-color')).toBe('#ffffff');
    expect(accent.accent()).toBe('#3584e4');

    accent.reset();
    expect(html().style.getPropertyValue('--accent-bg-color')).toBe('');
    expect(accent.accent()).toBeNull();
  });

  it('saves the choice', async () => {
    const accent = TestBed.inject(AccentService);
    await accent.setAccent('green');
    expect(localStorage.getItem('commonpoint-health-coreui.accent')).toBe('green');
    await accent.reset();
    expect(localStorage.getItem('commonpoint-health-coreui.accent')).toBe('default');
  });

  it('restores the saved accent over the initial one', async () => {
    localStorage.setItem('commonpoint-health-coreui.accent', 'pink');
    TestBed.configureTestingModule({ providers: [provideCommonPointHealthCoreUI({ accent: { initial: 'purple' } })] });
    await TestBed.inject(ApplicationInitStatus).donePromise;
    expect(TestBed.inject(AccentService).accent()).toBe('pink');
    expect(html().style.getPropertyValue('--accent-bg-color')).toBe('var(--accent-pink)');
  });

  it('ignores an invalid saved accent and applies the initial one without saving it', async () => {
    localStorage.setItem('commonpoint-health-coreui.accent', 'chartreuse');
    TestBed.configureTestingModule({
      providers: [provideCommonPointHealthCoreUI({ accent: { initial: 'teal', storage: LocalPreferenceStorage } })],
    });
    await TestBed.inject(ApplicationInitStatus).donePromise;
    expect(TestBed.inject(ACCENT_STORAGE)).toBeInstanceOf(LocalPreferenceStorage);
    expect(TestBed.inject(AccentService).accent()).toBe('teal');
    expect(localStorage.getItem('commonpoint-health-coreui.accent')).toBe('chartreuse');
  });

  it('reports which preset is selected', () => {
    TestBed.configureTestingModule({ providers: [provideCommonPointHealthCoreUI({ accent: { defaultPreset: 'teal' } })] });
    const accent = TestBed.inject(AccentService);
    expect(accent.selected()).toBe('teal');
    accent.setAccent('red', { persist: false });
    expect(accent.selected()).toBe('red');
    accent.setAccent('#123456', { persist: false });
    expect(accent.selected()).toBeNull();
  });

  it("falls back to the build default for 'system' without AccentColor support", () => {
    vi.spyOn(window.CSS, 'supports').mockReturnValue(false);
    const accent = TestBed.inject(AccentService);
    accent.setAccent('teal', { persist: false });
    accent.setAccent('system', { persist: false });
    expect(accent.systemAccentSupported).toBe(false);
    expect(accent.accent()).toBe('system');
    expect(accent.selected()).toBe('blue');
    expect(html().style.getPropertyValue('--accent-bg-color')).toBe('');
  });

  it("applies the OS AccentColor through the AA policy for 'system'", () => {
    vi.spyOn(window.CSS, 'supports').mockImplementation((p: string, v?: string) => p === 'color' && v === 'AccentColor');
    let os = 'rgb(53, 132, 228)'; // GNOME blue
    const original = window.getComputedStyle.bind(window);
    vi.spyOn(window, 'getComputedStyle').mockImplementation((el: Element) =>
      (el as HTMLElement).style?.color === 'accentcolor' || (el as HTMLElement).style?.color === 'AccentColor'
        ? ({ color: os } as CSSStyleDeclaration)
        : original(el),
    );
    const accent = TestBed.inject(AccentService);
    expect(accent.systemAccentSupported).toBe(true);
    accent.setAccent('system', { persist: false });
    expect(accent.selected()).toBe('system');
    expect(html().style.getPropertyValue('--accent-bg-color')).toBe('#2576d5');
    expect(html().style.getPropertyValue('--accent-fg-color')).toBe('#ffffff');

    os = 'rgb(46, 194, 126)'; // changed in the OS: read again on focus
    window.dispatchEvent(new Event('focus'));
    expect(html().style.getPropertyValue('--accent-bg-color')).not.toBe('#2576d5');
    accent.setAccent('teal', { persist: false });
    window.dispatchEvent(new Event('focus'));
    expect(html().style.getPropertyValue('--accent-bg-color')).toBe('var(--accent-teal)');
  });

  it('rejects unknown names and translucent colours', () => {
    const accent = TestBed.inject(AccentService);
    expect(() => accent.setAccent('chartreuse')).toThrow();
    expect(() => accent.setAccent('rgb(0 0 0 / 50%)')).toThrow();
  });

  it('accepts org presets and the dark-text policy from config', () => {
    TestBed.configureTestingModule({
      providers: [provideCommonPointHealthCoreUI({ accent: { presets: ['org-navy'], aaPolicy: 'dark-text' } })],
    });
    const accent = TestBed.inject(AccentService);
    accent.setAccent('org-navy');
    expect(html().style.getPropertyValue('--accent-bg-color')).toBe('var(--accent-org-navy)');
    accent.setAccent('#f6d32d');
    expect(html().style.getPropertyValue('--accent-bg-color')).toBe('#f6d32d');
    expect(html().style.getPropertyValue('--accent-fg-color')).toBe('rgb(0 0 0 / 80%)');
  });
});

describe('DensityService and FontService', () => {
  it('set the attributes and save to localStorage', async () => {
    const density = TestBed.inject(DensityService);
    const font = TestBed.inject(FontService);
    TestBed.tick();
    expect(html().getAttribute('data-cpui-density')).toBe('regular');
    expect(html().getAttribute('data-cpui-font')).toBe('adwaita');

    await density.setDensity('compact');
    await font.setFont('opendyslexic');
    TestBed.tick();
    expect(html().getAttribute('data-cpui-density')).toBe('compact');
    expect(html().getAttribute('data-cpui-font')).toBe('opendyslexic');
    expect(localStorage.getItem('commonpoint-health-coreui.density')).toBe('compact');
    expect(localStorage.getItem('commonpoint-health-coreui.font')).toBe('opendyslexic');
    expect(html().style.getPropertyValue('--cpui-density-level')).toBe('0.5');
  });

  it('take any level on the 0–100 scale and name the nearest stop', async () => {
    const density = TestBed.inject(DensityService);
    await density.setDensity(80);
    TestBed.tick();
    expect(density.level()).toBe(80);
    expect(density.density()).toBe('dense');
    expect(html().getAttribute('data-cpui-density')).toBe('dense');
    expect(html().style.getPropertyValue('--cpui-density-level')).toBe('0.8');
    expect(localStorage.getItem('commonpoint-health-coreui.density')).toBe('80');
    await density.setDensity(140);
    expect(density.level()).toBe(100);
    expect(localStorage.getItem('commonpoint-health-coreui.density')).toBe('dense');
    expect(nearestDensity(25)).toBe('regular');
    expect(nearestDensity(26)).toBe('compact');
  });

  it('restore saved values at startup and ignore invalid ones', async () => {
    localStorage.setItem('commonpoint-health-coreui.density', '35');
    localStorage.setItem('commonpoint-health-coreui.font', 'comic-sans');
    TestBed.configureTestingModule({ providers: [provideCommonPointHealthCoreUI()] });
    await TestBed.inject(ApplicationInitStatus).donePromise;
    expect(TestBed.inject(DensityService).level()).toBe(35);
    expect(TestBed.inject(DensityService).density()).toBe('compact');
    expect(TestBed.inject(FontService).font()).toBe('adwaita');
  });

  it('use a custom async storage (server sync)', async () => {
    @Injectable()
    class ProfileStorage implements PreferenceStorage {
      static saved = new Map<string, string>([['density', 'compact']]);
      async get(key: string) {
        return ProfileStorage.saved.get(key) ?? null;
      }
      async set(key: string, value: string) {
        ProfileStorage.saved.set(key, value);
      }
    }
    TestBed.configureTestingModule({ providers: [provideCommonPointHealthCoreUI({ density: { storage: ProfileStorage } })] });
    await TestBed.inject(ApplicationInitStatus).donePromise;
    const density = TestBed.inject(DensityService);
    expect(TestBed.inject(DENSITY_STORAGE)).toBeInstanceOf(ProfileStorage);
    expect(density.density()).toBe('compact');
    await density.setDensity('regular');
    expect(ProfileStorage.saved.get('density')).toBe('regular');
    expect(localStorage.getItem('commonpoint-health-coreui.density')).toBeNull();
  });

  it('applies theme pins and the initial accent from config', async () => {
    TestBed.configureTestingModule({
      providers: [provideCommonPointHealthCoreUI({ theme: { colorScheme: 'dark' }, accent: { initial: 'purple' } })],
    });
    await TestBed.inject(ApplicationInitStatus).donePromise;
    TestBed.tick();
    expect(html().getAttribute('data-cpui-color-scheme')).toBe('dark');
    expect(html().style.getPropertyValue('--accent-bg-color')).toBe('var(--accent-purple)');
  });
});

describe('breakpoint conditions', () => {
  const cases: [string, string][] = [
    ['min-width: 500px', '(min-width: 500px)'],
    ['max-height: 500', '(max-height: 500px)'],
    ['min-height: 400pt', '(min-height: 33.3333em)'],
    ['max-width: 400sp', '(max-width: 25em)'],
    ['min-aspect-ratio: 4/3', '(min-aspect-ratio: 4/3)'],
    ['max-aspect-ratio: 1', '(max-aspect-ratio: 1/1)'],
    ['max-width: 360sp or max-width: 360px', '((max-width: 22.5em) or (max-width: 360px))'],
    ['min-width: 1px and min-width: 2px or min-width: 3px', '(((min-width: 1px) and (min-width: 2px)) or (min-width: 3px))'],
    ['min-width: 400px and (max-aspect-ratio: 4/3 or max-height: 400px)', '((min-width: 400px) and ((max-aspect-ratio: 4/3) or (max-height: 400px)))'],
  ];
  for (const [input, expected] of cases) {
    it(`parses "${input}"`, () => expect(breakpointConditionToMediaQuery(input)).toBe(expected));
  }

  it('checks conditions against a size, bounds inclusive, pt and sp with the root font', () => {
    const check = (c: string, width: number, height: number, rootFontSize?: number) =>
      evaluateBreakpointCondition(parseBreakpointCondition(c), { width, height, rootFontSize });
    expect(check('max-width: 400px', 400, 0)).toBe(true);
    expect(check('max-width: 400px', 401, 0)).toBe(false);
    expect(check('min-height: 300pt', 0, 400)).toBe(true);
    expect(check('min-height: 300pt', 0, 399)).toBe(false);
    expect(check('min-height: 300pt', 0, 499, 20)).toBe(false);
    expect(check('min-height: 300pt', 0, 500, 20)).toBe(true);
    expect(check('max-width: 400sp', 500, 0, 20)).toBe(true);
    expect(check('max-width: 400sp', 500, 0)).toBe(false);
    expect(check('min-aspect-ratio: 4/3', 400, 300)).toBe(true);
    expect(check('max-aspect-ratio: 1', 400, 300)).toBe(false);
    expect(check('min-width: 1px and max-width: 2px or min-height: 10px', 5, 10)).toBe(true);
    expect(check('min-width: 1px and (max-width: 2px or min-height: 10px)', 5, 9)).toBe(false);
  });

  it('resolves the named breakpoints', () => {
    expect(breakpointConditionToMediaQuery('small')).toBe('(max-width: 25em)');
    expect(breakpointConditionToMediaQuery(' medium ')).toBe('(max-width: 34.375em)');
    expect(Object.keys(CPUI_BREAKPOINTS)).toEqual(['medium', 'small']);
  });

  it('rejects invalid conditions', () => {
    for (const bad of ['width: 3px', 'min-width: px', 'min-width: 3px and', '(min-width: 3px', 'min-width: 3em']) {
      expect(() => breakpointConditionToMediaQuery(bad)).toThrow(BreakpointConditionError);
    }
  });
});

describe('BreakpointService and cpuiBreakpoint', () => {
  @Component({
    imports: [CpuiBreakpoint],
    template: `
      <p *cpuiBreakpoint="condition(); else narrow" id="wide">wide</p>
      <ng-template #narrow><p id="narrow">narrow</p></ng-template>
    `,
  })
  class Host {
    readonly condition = signal('min-width: 600px');
  }

  it('renders the matching template and follows changes', async () => {
    const media = new FakeMediaMatcher();
    TestBed.configureTestingModule({ providers: [provideFakeMedia(media)] });
    const fixture = TestBed.createComponent(Host);
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('#narrow')).not.toBeNull();
    expect(el.querySelector('#wide')).toBeNull();

    media.set('(min-width: 600px)', true);
    await settle();
    await fixture.whenStable();
    expect(el.querySelector('#wide')).not.toBeNull();
    expect(el.querySelector('#narrow')).toBeNull();
    expect(TestBed.inject(BreakpointService).matches('min-width: 600px')()).toBe(true);
  });
});

describe('viewport breakpoints: the last matching one applies (decision 0039)', () => {
  @Component({
    imports: [CpuiBreakpoint],
    template: `
      <p *cpuiBreakpoint="'medium'" id="medium">medium</p>
      <p *cpuiBreakpoint="'small'" id="small">small</p>
    `,
  })
  class Host {}

  it('applies only the last matching breakpoint, as CpuiWindow does', async () => {
    const media = new FakeMediaMatcher();
    TestBed.configureTestingModule({ providers: [provideFakeMedia(media)] });
    const fixture = TestBed.createComponent(Host);
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;
    const service = TestBed.inject(BreakpointService);
    expect(el.querySelector('#medium')).toBeNull();
    expect(service.currentBreakpoint()).toBeNull();

    media.set('(max-width: 34.375em)', true);
    await settle();
    await fixture.whenStable();
    expect(el.querySelector('#medium')).not.toBeNull();

    media.set('(max-width: 25em)', true);
    await settle();
    await fixture.whenStable();
    expect(el.querySelector('#small')).not.toBeNull();
    expect(el.querySelector('#medium')).toBeNull();
    expect(service.currentBreakpoint()?.condition()).toBe('small');
    // matches() still answers for each condition on its own.
    expect(service.matches('medium')()).toBe(true);
  });
});
