// SPDX-License-Identifier: LGPL-3.0-or-later
import { InteractivityChecker } from '@angular/cdk/a11y';

/**
 * The elements in `root` that take keyboard focus, in DOM order. Internal shared foundation.
 * The CDK decides focusability and visibility; without layout (`checkVisibility` missing, as in a
 * DOM-only test environment) visibility can't be measured and is not required.
 */
export function __tabbables(root: HTMLElement, checker: InteractivityChecker): HTMLElement[] {
  const ignoreVisibility = typeof root.checkVisibility !== 'function';
  return [...root.querySelectorAll<HTMLElement>('*')].filter(
    (el) => !el.closest('[hidden], [inert]') && checker.isFocusable(el, { ignoreVisibility }) && checker.isTabbable(el),
  );
}
