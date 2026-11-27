// SPDX-License-Identifier: LGPL-3.0-or-later
import { ComponentHarness, type TestElement } from '@angular/cdk/testing';
import { AdwMenuButtonHarness } from 'adwaita-clinical/menu/testing';

/** Harness for `nav[adw-breadcrumbs]`. */
export class AdwBreadcrumbsHarness extends ComponentHarness {
  static hostSelector = '.adw-breadcrumbs';

  private readonly locations = this.locatorForAll('.adw-breadcrumbs-list:not(.adw-breadcrumbs-measure) > .adw-breadcrumb:not(.overflow) > .location');
  private readonly current = this.locatorFor('[aria-current="page"]');
  private readonly overflowButton = this.locatorForOptional(AdwMenuButtonHarness.with({ selector: '.overflow .location' }));

  /** The shown locations' names (the accessible name when only the icon shows). */
  async getLocations(): Promise<string[]> {
    const locations = await this.locations();
    return Promise.all(locations.map((l) => this.nameOf(l)));
  }

  /** The current location's name. */
  async getCurrent(): Promise<string> {
    return (await this.current()).text({ exclude: 'adw-icon' });
  }

  /** The overflow menu button, or null when nothing is folded. */
  async getOverflowButton(): Promise<AdwMenuButtonHarness | null> {
    return this.overflowButton();
  }

  /** Follows a shown location by name. */
  async clickLocation(name: string): Promise<void> {
    for (const l of await this.locations()) {
      if ((await this.nameOf(l)) === name) return l.click();
    }
    throw new Error(`No breadcrumb location named "${name}"`);
  }

  private async nameOf(location: TestElement): Promise<string> {
    return (await location.getAttribute('aria-label')) ?? (await location.text({ exclude: 'adw-icon' }));
  }
}
