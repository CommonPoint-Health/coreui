// SPDX-License-Identifier: LGPL-3.0-or-later
import { Type, inject } from '@angular/core';
import { _CdkPrivateStyleLoader } from '@angular/cdk/private';

/**
 * @internal Adds shared stylesheets to the page once per application, in the
 * order given (decision 0071). Each argument is a style-only component
 * (`__Cpui…Styles`); CDK's style loader creates it once, which makes Angular add
 * its stylesheet. Call it from a field initialiser or constructor.
 *
 * Why: a stylesheet listed in several components' `styleUrls` is compiled into
 * each of them, so the bundle carried `list.scss` twenty times. A component that
 * loads one shared sheet loads all of its sheets this way, so they keep their
 * cascade order (Angular adds a component's own styles before its constructor runs).
 */
export function __loadStyles(...sheets: Type<unknown>[]): void {
  const loader = inject(_CdkPrivateStyleLoader);
  for (const sheet of sheets) loader.load(sheet);
}
