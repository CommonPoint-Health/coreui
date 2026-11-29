// SPDX-License-Identifier: LGPL-3.0-or-later
// @ts-check
import eslint from '@eslint/js';
import tseslint from 'typescript-eslint';
import angular from 'angular-eslint';
import comments from '@eslint-community/eslint-plugin-eslint-comments/configs';
import { processTemplateFragments } from './tools/eslint-template-fragments.mjs';

export default tseslint.config(
  {
    ignores: ['**/*.generated.ts', 'dist/**', 'reference/**', 'worktrees/**', 'node_modules/**'],
  },
  {
    files: ['projects/adwaita-clinical/**/*.ts'],
    extends: [
      eslint.configs.recommended,
      ...tseslint.configs.recommended,
      ...angular.configs.tsRecommended,
      comments.recommended,
    ],
    rules: {
      // Selectors follow CLAUDE.md §5.3 (`adw-<name>`, `[adw-<name>]`), not the CLI prefix rule.
      '@angular-eslint/directive-selector': 'off',
      '@angular-eslint/component-selector': 'off',
      // §6.3: components use ViewEncapsulation.None.
      '@angular-eslint/use-component-view-encapsulation': 'off',
      // Public inputs are aliased to their attribute names on purpose (`aria-label`, `readonly`).
      '@angular-eslint/no-input-rename': 'off',
      '@angular-eslint/no-output-rename': 'off',
      // Harness filter interfaces extend BaseHarnessFilters with no members of their own (CDK pattern).
      '@typescript-eslint/no-empty-object-type': [
        'error',
        { allowInterfaces: 'with-single-extends' },
      ],
      // Baseline findings (docs/cleanup/baseline-2026-11-29.md); each becomes 'error' in the
      // cleanup PR that fixes it.
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_' }],
      'no-useless-assignment': 'error',
      'no-irregular-whitespace': 'error',
      '@typescript-eslint/no-unused-expressions': 'error',
      '@typescript-eslint/no-this-alias': 'error',
      '@angular-eslint/no-inputs-metadata-property': 'error',
      '@angular-eslint/prefer-on-push-component-change-detection': 'error',
      '@angular-eslint/prefer-signals': 'error',
      '@angular-eslint/use-lifecycle-interface': 'error',
      '@typescript-eslint/no-explicit-any': 'error',
      '@typescript-eslint/ban-ts-comment': [
        'error',
        { 'ts-expect-error': 'allow-with-description' },
      ],
      '@eslint-community/eslint-comments/require-description': 'error',
    },
  },
  {
    files: ['projects/adwaita-clinical/**/*.ts'],
    // Also lints templates that interpolate shared fragments (`${ROW_ACTIVATOR}`), and the fragments.
    processor: processTemplateFragments,
  },
  {
    files: ['projects/adwaita-clinical/**/*.html'],
    extends: [...angular.configs.templateRecommended, ...angular.configs.templateAccessibility],
    rules: {
      '@angular-eslint/template/interactive-supports-focus': 'error',
      // Accepted warnings: pointer shortcuts whose keyboard path is on another element
      // (docs/cleanup/report-2026-11-29.md).
      '@angular-eslint/template/click-events-have-key-events': 'warn',
      // aria-labelledby names an element as well as aria-label does; the rule's defaults omit it.
      // Accepted warnings: buttons whose component renders their content (adw-switch,
      // adw-menu-button, adw-tab-button) or that a <label for> names; the rule sees neither.
      '@angular-eslint/template/elements-content': ['warn', { allowList: ['aria-labelledby'] }],
    },
  },
);
