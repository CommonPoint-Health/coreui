// SPDX-License-Identifier: LGPL-3.0-or-later
import { BaseHarnessFilters, ComponentHarness, HarnessPredicate } from '@angular/cdk/testing';

export interface FileDropZoneHarnessFilters extends BaseHarnessFilters {
  /** The heading text (the compact zone's accessible name). */
  heading?: string | RegExp;
}

/**
 * Harness for `adw-file-drop-zone`. Harnesses can't hand files to an input or
 * a drop; tests add files with the component's `addFiles()`.
 */
export class AdwFileDropZoneHarness extends ComponentHarness {
  static hostSelector = '.adw-file-drop-zone';

  private readonly zone = this.locatorFor('.zone');
  private readonly headingEl = this.locatorForOptional('.zone-title');
  private readonly descriptionEl = this.locatorForOptional('.zone-description');
  private readonly chooseButton = this.locatorFor('button.choose');
  private readonly input = this.locatorFor('input[type="file"]');

  static with(options: FileDropZoneHarnessFilters = {}): HarnessPredicate<AdwFileDropZoneHarness> {
    return new HarnessPredicate(AdwFileDropZoneHarness, options).addOption('heading', options.heading, (h, heading) =>
      HarnessPredicate.stringMatches(h.getHeading(), heading),
    );
  }

  /** The heading shown, or the compact zone's accessible name. */
  async getHeading(): Promise<string> {
    const heading = await this.headingEl();
    if (heading) return (await heading.text()).trim();
    return (await (await this.zone()).getAttribute('aria-label')) ?? '';
  }

  async getDescription(): Promise<string | null> {
    const description = await this.descriptionEl();
    return description ? (await description.text()).trim() : null;
  }

  async getChooseLabel(): Promise<string> {
    return (await (await this.chooseButton()).text()).trim();
  }

  /** The `accept` list of the native file input. */
  async getAccept(): Promise<string> {
    return (await (await this.input()).getProperty<string>('accept')) ?? '';
  }

  async isMultiple(): Promise<boolean> {
    return (await (await this.input()).getProperty<boolean>('multiple')) ?? false;
  }

  async isDisabled(): Promise<boolean> {
    return (await this.chooseButton()).getProperty<boolean>('disabled');
  }

  /** Whether the bound form control shows as invalid (`aria-invalid` on the zone's group). */
  async isInvalid(): Promise<boolean> {
    return (await (await this.locatorFor('[role="group"]')()).getAttribute('aria-invalid')) === 'true';
  }

  async isCompact(): Promise<boolean> {
    return (await this.host()).hasClass('compact');
  }

  /** Whether an accepted drag is over the zone. */
  async isDragActive(): Promise<boolean> {
    return (await (await this.zone()).getAttribute('data-drop-active')) !== null;
  }

  /** Whether the files dragged over the zone can't be added. */
  async isDragRejected(): Promise<boolean> {
    return (await (await this.zone()).getAttribute('data-drop-reject')) !== null;
  }

  async focusChooseButton(): Promise<void> {
    return (await this.chooseButton()).focus();
  }
}
