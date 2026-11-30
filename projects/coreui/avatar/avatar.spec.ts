// SPDX-License-Identifier: LGPL-3.0-or-later
import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { TestBed } from '@angular/core/testing';
import { CpuiAvatar, avatarColorIndex, avatarInitials } from './avatar';
import { CpuiAvatarHarness } from './testing/avatar-harness';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CpuiAvatar],
  template: `
    <cpui-avatar id="a" [text]="name()" showInitials [size]="48" />
    <cpui-avatar id="b" text="Grace Hopper" />
    <cpui-avatar id="c" />
    <cpui-avatar id="d" text="Small" showInitials [size]="20" />
    <cpui-avatar id="e" text="Photo" [src]="src()" showInitials />
  `,
})
class Host {
  readonly name = signal('Ada Lovelace');
  readonly src = signal<string | null>('data:image/gif;base64,R0lGODlhAQABAIAAAP///wAAACH5BAEAAAAALAAAAAABAAEAAAICRAEAOw==');
}

describe('avatarColorIndex', () => {
  it('matches libadwaita: g_str_hash (text) % 14 + 1', () => {
    // Golden values from GLib's own g_str_hash (computed once with GLib 2.90).
    const glib: Record<string, number> = {
      a: 11,
      'Ada Lovelace': 11,
      'Grace Hopper': 6,
      'Zoë Ångström': 5,
      'محمد': 14,
      'Mary Seacole': 9,
      // Seen in the libadwaita demo's Avatar page (lime, brown).
      'Rachid Galinier': 4,
      'Jakub Berat': 13,
    };
    for (const [name, color] of Object.entries(glib)) expect(avatarColorIndex(name)).toBe(color);
  });
});

describe('avatarInitials', () => {
  it('takes the first letter and the one after the last space, upper-cased', () => {
    expect(avatarInitials('ada lovelace')).toBe('AL');
    expect(avatarInitials('Ada King Lovelace')).toBe('AL');
    expect(avatarInitials('  Cher  ')).toBe('C');
    expect(avatarInitials('Zoë Ångström')).toBe('ZÅ');
    expect(avatarInitials('')).toBe('');
  });
});

describe('CpuiAvatar', () => {
  function setup() {
    const fixture = TestBed.createComponent(Host);
    fixture.detectChanges();
    return { fixture, host: fixture.componentInstance, loader: TestbedHarnessEnvironment.loader(fixture) };
  }

  it('shows initials, the colour from the text and an accessible name', async () => {
    const { host, loader } = setup();
    const a = await loader.getHarness(CpuiAvatarHarness.with({ selector: '#a' }));
    expect(await a.getContent()).toBe('initials');
    expect(await a.getInitials()).toBe('AL');
    expect(await a.getColor()).toBe(avatarColorIndex('Ada Lovelace'));
    expect(await a.getLabel()).toBe('Avatar of Ada Lovelace');
    host.name.set('Mary Seacole');
    expect(await a.getInitials()).toBe('MS');
    expect(await a.getColor()).toBe(avatarColorIndex('Mary Seacole'));
  });

  it('shows the icon without showInitials, and is decorative without text', async () => {
    const { fixture, loader } = setup();
    expect(await (await loader.getHarness(CpuiAvatarHarness.with({ selector: '#b' }))).getContent()).toBe('icon');
    const c = fixture.nativeElement.querySelector('#c') as HTMLElement;
    expect(c.getAttribute('aria-hidden')).toBe('true');
    expect(c.hasAttribute('role')).toBe(false);
    expect(c.classList.contains('color14')).toBe(true);
  });

  it('marks small avatars as contrasted', async () => {
    const { fixture } = setup();
    expect((fixture.nativeElement.querySelector('#d') as HTMLElement).classList.contains('contrasted')).toBe(true);
    expect((fixture.nativeElement.querySelector('#a') as HTMLElement).classList.contains('contrasted')).toBe(false);
  });

  it('shows the image, and falls back when it fails to load', async () => {
    const { fixture, loader } = setup();
    const e = await loader.getHarness(CpuiAvatarHarness.with({ selector: '#e' }));
    expect(await e.getContent()).toBe('image');
    fixture.nativeElement.querySelector('#e img').dispatchEvent(new Event('error'));
    expect(await e.getContent()).toBe('initials');
  });
});
