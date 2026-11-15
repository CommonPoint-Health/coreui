// SPDX-License-Identifier: LGPL-3.0-or-later
import { ApplicationInitStatus, Component, DOCUMENT, Injectable, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { AccentService } from './accent';
import { AdwBreakpoint, BreakpointService } from './breakpoint';
import { breakpointConditionToMediaQuery, BreakpointConditionError } from './breakpoint-condition';
import { provideAdwaitaClinical } from './config';
import { DensityService } from './density';
import { FontService } from './font';
import { DENSITY_STORAGE, PreferenceStorage } from './preference-storage';
import { ThemeService } from './theme';
import { FakeMediaMatcher, provideFakeMedia } from './testing-media';

// CDK's BreakpointObserver debounces media changes by a macrotask.
const settle = () => new Promise((r) => setTimeout(r, 0));
const html = () => TestBed.inject(DOCUMENT).documentElement;

afterEach(() => {
  const root = document.documentElement;
  for (const a of ['data-ac-color-scheme', 'data-ac-contrast', 'data-ac-density', 'data-ac-font']) root.removeAttribute(a);
  root.removeAttribute('style');
  localStorage.clear();
});

describe('ThemeService', () => {
  it('follows the system until pinned, and sets the attributes', async () => {
    const media = new FakeMediaMatcher();
    TestBed.configureTestingModule({ providers: [provideFakeMedia(media)] });
    const theme = TestBed.inject(ThemeService);
    TestBed.tick();
    expect(theme.dark()).toBe(false);
    expect(html().hasAttribute('data-ac-color-scheme')).toBe(false);

    media.set('(prefers-color-scheme: dark)', true);
    await settle();
    expect(theme.dark()).toBe(true);

    theme.setColorScheme('light');
    TestBed.tick();
    expect(theme.dark()).toBe(false);
    expect(html().getAttribute('data-ac-color-scheme')).toBe('light');

    theme.setContrast('more');
    TestBed.tick();
    expect(theme.highContrast()).toBe(true);
    expect(html().getAttribute('data-ac-contrast')).toBe('more');

    theme.setColorScheme('system');
    TestBed.tick();
    expect(html().hasAttribute('data-ac-color-scheme')).toBe(false);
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

  it('rejects unknown names and translucent colours', () => {
    const accent = TestBed.inject(AccentService);
    expect(() => accent.setAccent('chartreuse')).toThrow();
    expect(() => accent.setAccent('rgb(0 0 0 / 50%)')).toThrow();
  });

  it('accepts org presets and the dark-text policy from config', () => {
    TestBed.configureTestingModule({
      providers: [provideAdwaitaClinical({ accent: { presets: ['org-navy'], aaPolicy: 'dark-text' } })],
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
    expect(html().getAttribute('data-ac-density')).toBe('regular');
    expect(html().getAttribute('data-ac-font')).toBe('adwaita');

    await density.setDensity('compact');
    await font.setFont('opendyslexic');
    TestBed.tick();
    expect(html().getAttribute('data-ac-density')).toBe('compact');
    expect(html().getAttribute('data-ac-font')).toBe('opendyslexic');
    expect(localStorage.getItem('adwaita-clinical.density')).toBe('compact');
    expect(localStorage.getItem('adwaita-clinical.font')).toBe('opendyslexic');
  });

  it('restore saved values at startup and ignore invalid ones', async () => {
    localStorage.setItem('adwaita-clinical.density', 'compact');
    localStorage.setItem('adwaita-clinical.font', 'comic-sans');
    TestBed.configureTestingModule({ providers: [provideAdwaitaClinical()] });
    await TestBed.inject(ApplicationInitStatus).donePromise;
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
    TestBed.configureTestingModule({ providers: [provideAdwaitaClinical({ density: { storage: ProfileStorage } })] });
    await TestBed.inject(ApplicationInitStatus).donePromise;
    const density = TestBed.inject(DensityService);
    expect(TestBed.inject(DENSITY_STORAGE)).toBeInstanceOf(ProfileStorage);
    expect(density.density()).toBe('compact');
    await density.setDensity('regular');
    expect(ProfileStorage.saved.get('density')).toBe('regular');
    expect(localStorage.getItem('adwaita-clinical.density')).toBeNull();
  });

  it('applies theme pins and the initial accent from config', async () => {
    TestBed.configureTestingModule({
      providers: [provideAdwaitaClinical({ theme: { colorScheme: 'dark' }, accent: { initial: 'purple' } })],
    });
    await TestBed.inject(ApplicationInitStatus).donePromise;
    TestBed.tick();
    expect(html().getAttribute('data-ac-color-scheme')).toBe('dark');
    expect(html().style.getPropertyValue('--accent-bg-color')).toBe('var(--accent-purple)');
  });
});

describe('breakpoint conditions', () => {
  const cases: [string, string][] = [
    ['min-width: 500px', '(min-width: 500px)'],
    ['max-height: 500', '(max-height: 500px)'],
    ['min-height: 400pt', '(min-height: 400pt)'],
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

  it('rejects invalid conditions', () => {
    for (const bad of ['width: 3px', 'min-width: px', 'min-width: 3px and', '(min-width: 3px', 'min-width: 3em']) {
      expect(() => breakpointConditionToMediaQuery(bad)).toThrow(BreakpointConditionError);
    }
  });
});

describe('BreakpointService and adwBreakpoint', () => {
  @Component({
    imports: [AdwBreakpoint],
    template: `
      <p *adwBreakpoint="condition(); else narrow" id="wide">wide</p>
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
