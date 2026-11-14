// SPDX-License-Identifier: LGPL-3.0-or-later
import type { StorybookConfig } from '@storybook/angular-vite';

const config: StorybookConfig = {
  stories: ['./*.mdx', '../projects/adwaita-clinical/**/*.mdx', '../projects/adwaita-clinical/**/*.stories.ts'],
  addons: ['@storybook/addon-docs', '@storybook/addon-a11y', '@storybook/addon-vitest'],
  framework: '@storybook/angular-vite',
  staticDirs: [{ from: '../projects/adwaita-clinical/fonts', to: '/assets/adwaita-clinical/fonts' }],
  core: { disableTelemetry: true },
};
export default config;
