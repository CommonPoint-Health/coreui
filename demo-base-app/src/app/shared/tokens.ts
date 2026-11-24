// SPDX-License-Identifier: LGPL-3.0-or-later
import { InjectionToken } from '@angular/core';
import type { TestEnvironment } from './test-environment';

/** The locale and direction the demo started with. */
export const TEST_ENVIRONMENT = new InjectionToken<TestEnvironment>('TEST_ENVIRONMENT');
