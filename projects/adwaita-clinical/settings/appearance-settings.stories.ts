// SPDX-License-Identifier: LGPL-3.0-or-later
import type { Meta, StoryObj } from '@storybook/angular-vite';
import { moduleMetadata } from '@storybook/angular-vite';
import { expect, waitFor } from 'storybook/test';
import { AdwSwitchRow } from 'adwaita-clinical/list';
import { AdwPreferencesGroup, AdwPreferencesPage } from 'adwaita-clinical/preferences';
import { AdwAppearanceSettings } from './appearance-settings';

const meta: Meta<AdwAppearanceSettings> = {
  title: 'Lists/Appearance Settings',
  component: AdwAppearanceSettings,
  tags: ['autodocs'],
  decorators: [
    moduleMetadata({ imports: [AdwAppearanceSettings, AdwPreferencesPage, AdwPreferencesGroup, AdwSwitchRow] }),
  ],
  parameters: {
    docs: {
      description: {
        component:
          'Import from `adwaita-clinical/settings`. `adw-appearance-settings` is a preferences group with the ' +
          "user's appearance settings, each wired to its service, which applies and saves the choice: colour " +
          'scheme (toggle group, `ThemeService`), high contrast (switch row, `ThemeService`), accent colour ' +
          '(swatches, `AccentService`; System where the browser reports the OS accent), density (scale: Regular – Compact – Dense, ' +
          '`DensityService`) and document font (combo row, `FontService`). Inputs: `rows` (which rows, in ' +
          'order: `color-scheme`, `contrast`, `accent`, `density`, `font`), `accents` (presets on offer), ' +
          '`systemAccent`, `title` (default "Appearance"), `description`, `separateRows`. Works in a ' +
          'preferences page or dialog, or on a plain page. The toolbar of this Storybook goes through the ' +
          'same services, so the rows follow it. Harness: `adwaita-clinical/settings/testing`.',
      },
    },
  },
};
export default meta;

type Story = StoryObj<AdwAppearanceSettings>;

export const InPreferencesPage: Story = {
  render: () => ({
    template: `
      <adw-preferences-page class="background" title="Preferences" style="block-size: 600px">
        <adw-appearance-settings />
        <adw-preferences-group title="Notifications">
          <adw-switch-row title="Critical results" [active]="true" />
        </adw-preferences-group>
      </adw-preferences-page>`,
  }),
};

export const ChosenRows: Story = {
  render: () => ({
    template: `
      <div class="background" style="padding: 24px 12px; display: grid; gap: 24px; max-inline-size: 600px">
        <adw-appearance-settings title="Display" description="Applies to this device"
                                 [rows]="['density', 'font']" />
        <adw-appearance-settings title="Colors" [rows]="['color-scheme', 'accent']"
                                 [accents]="['blue', 'teal', 'green', 'purple']" [systemAccent]="false" />
      </div>`,
  }),
};

export const SeparateRows: Story = {
  render: () => ({
    template: `
      <div class="background" style="padding: 24px 12px; max-inline-size: 600px">
        <adw-appearance-settings separateRows [rows]="['color-scheme', 'contrast', 'accent']" />
      </div>`,
  }),
};

/** Arrow keys move through the accent swatches and select. */
export const AccentKeyboard: Story = {
  tags: ['no-visual'],
  render: () => ({
    template: `
      <div class="background" style="padding: 24px 12px; max-inline-size: 600px">
        <adw-appearance-settings [rows]="['accent']" [systemAccent]="false" />
      </div>`,
  }),
  play: async ({ canvasElement }) => {
    const swatches = [...canvasElement.querySelectorAll<HTMLElement>('.adw-accent-swatch')];
    const press = (el: Element | null, key: string) => {
      const keyCodes: Record<string, number> = { ArrowRight: 39, ArrowLeft: 37, Home: 36 };
      const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true });
      Object.defineProperty(event, 'keyCode', { value: keyCodes[key] });
      el?.dispatchEvent(event);
    };
    const start = swatches.find((s) => s.getAttribute('tabindex') === '0')!;
    start.focus();
    const rtl = document.documentElement.dir === 'rtl';
    press(start, rtl ? 'ArrowLeft' : 'ArrowRight');
    const startIndex = swatches.indexOf(start);
    // In RTL, ArrowLeft moves forward in the visual row, while ArrowRight moves backward.
    // Both physical directions are handled by FocusKeyManager's horizontal RTL orientation.
    const next = swatches[(startIndex + 1) % swatches.length]!;
    await expect(document.activeElement).toBe(next);
    // The state is rendered at the next change detection.
    await waitFor(() => expect(next.getAttribute('aria-checked')).toBe('true'));
    press(next, 'Home');
    await expect(document.activeElement).toBe(swatches[0]);
    await waitFor(() => expect(swatches[0]!.getAttribute('aria-checked')).toBe('true'));
  },
};
