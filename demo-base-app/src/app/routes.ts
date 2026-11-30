// SPDX-License-Identifier: LGPL-3.0-or-later
import type { Type } from '@angular/core';
import type { Routes } from '@angular/router';
import type { IconName } from 'commonpoint-health-coreui/icon';

export interface DemoPage {
  path: string;
  title: string;
  subtitle: string;
  icon: IconName;
  section: string;
  load: () => Promise<Type<unknown>>;
}

/** Sidebar sections, in order. */
export const SECTIONS = ['Start', 'Widgets', 'Testing'] as const;

/**
 * Every page of the demo, in sidebar order (the sidebar's `selected` index is
 * an index into this list). Pages are lazy-loaded, as an app's would be.
 */
export const PAGES: readonly DemoPage[] = [
  {
    path: 'overview',
    title: 'Overview',
    subtitle: 'What this app covers',
    icon: 'go-home-symbolic',
    section: 'Start',
    load: () => import('./pages/overview').then((m) => m.OverviewPage),
  },
  {
    path: 'buttons',
    title: 'Buttons & Menus',
    subtitle: 'Buttons, toggles, menus, links',
    icon: 'buttons-symbolic',
    section: 'Widgets',
    load: () => import('./pages/buttons').then((m) => m.ButtonsPage),
  },
  {
    path: 'inputs',
    title: 'Inputs',
    subtitle: 'Entries, choices, pickers',
    icon: 'checkbox-symbolic',
    section: 'Widgets',
    load: () => import('./pages/inputs').then((m) => m.InputsPage),
  },
  {
    path: 'forms',
    title: 'Forms & Dates',
    subtitle: 'Form fields, dates, times, chips, files',
    icon: 'calendar-symbolic',
    section: 'Widgets',
    load: () => import('./pages/forms').then((m) => m.FormsPage),
  },
  {
    path: 'lists',
    title: 'Lists & Rows',
    subtitle: 'Boxed lists, rows, preferences',
    icon: 'checklist-symbolic',
    section: 'Widgets',
    load: () => import('./pages/lists').then((m) => m.ListsPage),
  },
  {
    path: 'layout',
    title: 'Layout',
    subtitle: 'Containers and adaptive layout',
    icon: 'clamp-symbolic',
    section: 'Widgets',
    load: () => import('./pages/layout').then((m) => m.LayoutPage),
  },
  {
    path: 'navigation',
    title: 'Navigation',
    subtitle: 'Stacks, switchers, tabs',
    icon: 'compass-symbolic',
    section: 'Widgets',
    load: () => import('./pages/navigation').then((m) => m.NavigationPage),
  },
  {
    path: 'feedback',
    title: 'Feedback & Dialogs',
    subtitle: 'Toasts, banners, dialogs, progress',
    icon: 'bell-symbolic',
    section: 'Widgets',
    load: () => import('./pages/feedback').then((m) => m.FeedbackPage),
  },
  {
    path: 'data',
    title: 'Data Views',
    subtitle: 'Column view and grid view',
    icon: 'data-symbolic',
    section: 'Widgets',
    load: () => import('./pages/data').then((m) => m.DataPage),
  },
  {
    path: 'icons',
    title: 'Icons',
    subtitle: 'Every icon in the icon font',
    icon: 'image-symbolic',
    section: 'Widgets',
    load: () => import('./pages/icons').then((m) => m.IconsPage),
  },
  {
    path: 'test-controls',
    title: 'Test Controls',
    subtitle: 'Appearance, locale, direction',
    icon: 'cogged-wheel-symbolic',
    section: 'Testing',
    load: () => import('./pages/test-controls').then((m) => m.TestControlsPage),
  },
];

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'overview' },
  ...PAGES.map((p) => ({ path: p.path, title: `${p.title} – CommonPoint Health CoreUI Demo`, loadComponent: p.load })),
  { path: '**', redirectTo: 'overview' },
];
