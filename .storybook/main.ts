// SPDX-License-Identifier: LGPL-3.0-or-later
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { StorybookConfig } from '@storybook/angular-vite';

const lib = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../projects/adwaita-clinical');

const config: StorybookConfig = {
  stories: ['./*.mdx', '../projects/adwaita-clinical/**/*.stories.ts'],
  addons: [
    {
      name: 'addon-storybook-sync',
      options: {
        port: Number(process.env.WEBSTORM_ADDON_STORYBOOK_SYNC_PORT) || undefined,
      },
    },'@storybook/addon-docs', '@storybook/addon-a11y', '@storybook/addon-vitest'],
  framework: '@storybook/angular-vite',
  staticDirs: [{ from: '../projects/adwaita-clinical/fonts', to: '/assets/adwaita-clinical/fonts' }],
  core: { disableTelemetry: true },
  // Secondary entry points import each other as `adwaita-clinical/<entry>`
  // (tsconfig paths); Vite needs the same mapping.
  viteFinal: (vite) => ({
    ...vite,
    resolve: {
      ...vite.resolve,
      alias: [
        ...(Array.isArray(vite.resolve?.alias) ? vite.resolve.alias : Object.entries(vite.resolve?.alias ?? {}).map(([find, replacement]) => ({ find, replacement }))),
        { find: /^adwaita-clinical\/([\w-]+(?:\/testing)?)$/, replacement: `${lib}/$1/public-api.ts` },
        { find: /^adwaita-clinical$/, replacement: `${lib}/src/public-api.ts` },
      ],
    },
  }),
};
export default config;
