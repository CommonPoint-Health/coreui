// SPDX-License-Identifier: LGPL-3.0-or-later
import { ADWAITA_CLINICAL_VERSION } from './public-api';

describe('adwaita-clinical root entry', () => {
  it('exports a version and has $localize available', () => {
    expect(ADWAITA_CLINICAL_VERSION).toMatch(/^\d+\.\d+\.\d+/);
    expect($localize`:@@adw.test.smoke:Close`).toBe('Close');
  });
});
