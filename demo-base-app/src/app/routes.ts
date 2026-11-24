// SPDX-License-Identifier: LGPL-3.0-or-later
import type { Type } from '@angular/core';
import type { Routes } from '@angular/router';
import type { IconName } from 'adwaita-clinical/icon';

export interface DemoPage {
  path: string;
  title: string;
  subtitle: string;
  icon: IconName;
  section: string;
  load: () => Promise<Type<unknown>>;
}

/** Sidebar sections, in order. */
export const SECTIONS = ['Start', 'Widgets', 'Scenarios', 'Testing'] as const;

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
    path: 'intake',
    title: 'Patient Intake',
    subtitle: 'A validated reactive form',
    icon: 'contact-symbolic',
    section: 'Scenarios',
    load: () => import('./pages/intake').then((m) => m.IntakePage),
  },
  {
    path: 'chart',
    title: 'Patient Chart',
    subtitle: 'Drill-down workflow',
    icon: 'cardiology-symbolic',
    section: 'Scenarios',
    load: () => import('./pages/chart').then((m) => m.ChartPage),
  },
  {
    path: 'test-controls',
    title: 'Test Controls',
    subtitle: 'Appearance, locale, direction',
    icon: 'cogged-wheel-symbolic',
    section: 'Testing',
    load: () => import('./pages/test-controls').then((m) => m.TestControlsPage),
  },
  {
    path: 'events',
    title: 'Event Log',
    subtitle: 'Outputs emitted by widgets',
    icon: 'bug-symbolic',
    section: 'Testing',
    load: () => import('./pages/events').then((m) => m.EventsPage),
  },
];

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'overview' },
  ...PAGES.map((p) => ({ path: p.path, title: `${p.title} – Adwaita Clinical Demo`, loadComponent: p.load })),
  { path: '**', redirectTo: 'overview' },
];
