// SPDX-License-Identifier: LGPL-3.0-or-later
//
// Phase 2a C1: a permanent console-error check over every story. A story fails
// when, between its render and the end of its play function, the page logs a
// console error, an Angular runtime warning (`NG0…`), an uncaught error or an
// unhandled rejection. `npm run test:stories` runs it for every story; in the
// Storybook UI the failure shows in the story's interactions panel.
//
// A story that logs on purpose sets `parameters: { consoleCheck: { allow: [/pattern/] } }`
// with a reason beside it.
import type { StoryContext } from '@storybook/angular-vite';

interface ConsoleCheckParameters {
  /** Messages matching one of these are expected and ignored. */
  allow?: RegExp[];
}

const logged: string[] = [];
let installed = false;

const text = (values: unknown[]): string =>
  values
    .map((v) => (v instanceof Error ? `${v.name}: ${v.message}` : typeof v === 'string' ? v : String(v)))
    .join(' ');

function install(): void {
  if (installed) return;
  installed = true;
  const error = console.error.bind(console);
  const warn = console.warn.bind(console);
  console.error = (...values: unknown[]) => {
    logged.push(`console.error: ${text(values)}`);
    error(...values);
  };
  // Only Angular's runtime warnings (NG0…): other libraries' advice is not a bug of ours.
  console.warn = (...values: unknown[]) => {
    const message = text(values);
    if (/\bNG0\d+/.test(message)) logged.push(`console.warn: ${message}`);
    warn(...values);
  };
  window.addEventListener('error', (event) => logged.push(`uncaught: ${event.message}`));
  window.addEventListener('unhandledrejection', (event) =>
    logged.push(`unhandled rejection: ${text([event.reason])}`),
  );
}

export function consoleCheckBeforeEach(): void {
  install();
  logged.length = 0;
}

export function consoleCheckAfterEach(context: StoryContext): void {
  const allow = (context.parameters['consoleCheck'] as ConsoleCheckParameters | undefined)?.allow ?? [];
  const found = logged.filter((message) => !allow.some((pattern) => pattern.test(message)));
  logged.length = 0;
  if (found.length) {
    throw new Error(`The story logged ${found.length} error(s):\n${found.join('\n')}`);
  }
}
