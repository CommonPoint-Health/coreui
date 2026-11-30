// SPDX-License-Identifier: LGPL-3.0-or-later
// Derived from libadwaita src/adw-adaptive-preview.c and adw-adaptive-preview-presets-private.h
// (LGPL-2.1-or-later), used under LGPL-3.0-or-later.
//
// CpuiAdaptivePreview as a Storybook decorator (decision 0038): the toolbar's
// Device, Shell and Orientation items put the story on a device's screen, at
// the device's size in CSS pixels, inside its bezels and between the shell's
// bars. A dev tool, not a library export. Off by default, so stories, tests
// and visual baselines are unchanged. Not ported: notches, screen
// corners' cut-outs, scale to fit, the inspector's screenshot button.
import type { Decorator } from '@storybook/angular-vite';

interface DevicePreset {
  id: string;
  title: string;
  /** Screen in device pixels, portrait. */
  width: number;
  height: number;
  /** Inches. */
  diagonal: number;
  scale: number;
  /** Screen corner radii in device pixels (to match gmobile). */
  topScreenCorners: number;
  bottomScreenCorners: number;
  /** Bezels and device corners in inches. */
  topBezel: number;
  sideBezel: number;
  bottomBezel: number;
  topDeviceCorners: number;
  bottomDeviceCorners: number;
}

// adw-adaptive-preview-presets-private.h device_presets (Custom is the toolbar's "Off").
const DEVICES: readonly DevicePreset[] = [
  { id: 'generic-phone', title: 'Generic Phone', width: 720, height: 1440, diagonal: 5.85, scale: 2, topScreenCorners: 0, bottomScreenCorners: 0, topBezel: 0.48, sideBezel: 0.18, bottomBezel: 0.48, topDeviceCorners: 0.4, bottomDeviceCorners: 0.4 },
  { id: 'generic-tablet', title: 'Generic Tablet', width: 1280, height: 800, diagonal: 10, scale: 1, topScreenCorners: 0, bottomScreenCorners: 0, topBezel: 0.25, sideBezel: 0.25, bottomBezel: 0.25, topDeviceCorners: 0.25, bottomDeviceCorners: 0.25 },
  { id: 'oneplus6', title: 'OnePlus 6', width: 1080, height: 2280, diagonal: 6.28, scale: 3, topScreenCorners: 80, bottomScreenCorners: 60, topBezel: 0.139, sideBezel: 0.139, bottomBezel: 0.275, topDeviceCorners: 0.33, bottomDeviceCorners: 0.33 },
  { id: 'oneplus6t', title: 'OnePlus 6T', width: 1080, height: 2340, diagonal: 6.41, scale: 3, topScreenCorners: 120, bottomScreenCorners: 120, topBezel: 0.129, sideBezel: 0.129, bottomBezel: 0.253, topDeviceCorners: 0.425, bottomDeviceCorners: 0.425 },
];

// shell_presets: top and bottom bar heights in CSS pixels.
const SHELLS: Record<string, { title: string; top: number; bottom: number }> = {
  desktop: { title: 'Desktop Shell', top: 32, bottom: 0 },
  mobile: { title: 'Mobile Shell', top: 32, bottom: 18 },
  phosh: { title: 'Phosh', top: 32, bottom: 15 },
  fullscreen: { title: 'Fullscreen', top: 0, bottom: 0 },
};

export const ADAPTIVE_PREVIEW_GLOBAL_TYPES = {
  device: {
    description: 'Adaptive preview: device (off by default)',
    toolbar: {
      title: 'Device',
      icon: 'mobile',
      items: [{ value: 'off', title: 'Off' }, ...DEVICES.map((d) => ({ value: d.id, title: d.title }))],
      dynamicTitle: true,
    },
  },
  deviceShell: {
    description: 'Adaptive preview: shell bars',
    toolbar: {
      title: 'Shell',
      icon: 'sidebaralt',
      items: Object.entries(SHELLS).map(([value, s]) => ({ value, title: s.title })),
      dynamicTitle: true,
    },
  },
  deviceOrientation: {
    description: 'Adaptive preview: orientation',
    toolbar: { title: 'Orientation', icon: 'redirect', items: ['portrait', 'landscape'], dynamicTitle: true },
  },
};

// DEFAULT_SHELL_PRESET is the mobile shell.
export const ADAPTIVE_PREVIEW_INITIAL_GLOBALS = { device: 'off', deviceShell: 'mobile', deviceOrientation: 'portrait' };

/** The frame's CSS custom properties for a device (adw-adaptive-preview.c update_device / get_dpi). */
export function deviceFrame(device: DevicePreset, shell: { top: number; bottom: number }, landscape: boolean) {
  const dpi = Math.hypot(device.width, device.height) / device.diagonal;
  const px = (inches: number) => Math.round((inches * dpi) / device.scale);
  let width = device.width / device.scale;
  let height = device.height / device.scale;
  // A rotated device keeps its shape; the tablet is landscape already.
  if (landscape) [width, height] = [height, width];
  return {
    '--cpui-preview-screen-width': `${width}px`,
    '--cpui-preview-screen-height': `${height}px`,
    '--cpui-preview-top-bar': `${shell.top}px`,
    '--cpui-preview-bottom-bar': `${shell.bottom}px`,
    '--cpui-preview-top-bezel': `${px(device.topBezel)}px`,
    '--cpui-preview-side-bezel': `${px(device.sideBezel)}px`,
    '--cpui-preview-bottom-bezel': `${px(device.bottomBezel)}px`,
    '--cpui-preview-top-device-corner': `${px(device.topDeviceCorners)}px`,
    '--cpui-preview-bottom-device-corner': `${px(device.bottomDeviceCorners)}px`,
    '--cpui-preview-top-screen-corner': `${device.topScreenCorners / device.scale}px`,
    '--cpui-preview-bottom-screen-corner': `${device.bottomScreenCorners / device.scale}px`,
  };
}

/**
 * Wraps a story's template in the device frame while a device is chosen.
 * Stories without a template (rendered from `component` and args) are left as they are.
 */
export const adaptivePreview: Decorator = (storyFn, context) => {
  const story = storyFn();
  const g = context.globals as Record<string, string | undefined>;
  const device = DEVICES.find((d) => d.id === g['device']);
  if (!device || story.template === undefined || context.viewMode === 'docs') return story;
  const shell = SHELLS[g['deviceShell'] ?? 'mobile'] ?? SHELLS['mobile']!;
  const frame = deviceFrame(device, shell, g['deviceOrientation'] === 'landscape');
  const style = Object.entries(frame)
    .map(([k, v]) => `${k}: ${v}`)
    .join('; ');
  const landscape = g['deviceOrientation'] === 'landscape';
  return {
    ...story,
    template: `
      <div class="cpui-adaptive-preview" data-cpui-device="${device.id}" style="${style}">
        <div class="device-view" [class.landscape]="${landscape}">
          <div class="screen-view">
            <div class="shell-top-bar" aria-hidden="true"></div>
            <div class="screen">${story.template}</div>
            <div class="shell-bottom-bar" aria-hidden="true"></div>
          </div>
        </div>
      </div>`,
  };
};
