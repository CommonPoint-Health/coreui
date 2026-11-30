// SPDX-License-Identifier: LGPL-3.0-or-later

/** Locale-aware fixed-digit formatting and parsing for CpuiSpinButton. Internal. */
export class NumberText {
  private readonly format: Intl.NumberFormat;
  private readonly decimal: string;
  private readonly minus: string;

  constructor(locale: string, digits: number) {
    this.format = new Intl.NumberFormat(locale, {
      minimumFractionDigits: digits,
      maximumFractionDigits: digits,
      useGrouping: false,
    });
    const parts = new Intl.NumberFormat(locale).formatToParts(-1.5);
    this.decimal = parts.find((p) => p.type === 'decimal')?.value ?? '.';
    this.minus = parts.find((p) => p.type === 'minusSign')?.value ?? '-';
  }

  toText(value: number | null): string {
    return value === null ? '' : this.format.format(value);
  }

  /** The number in `text`, or null for empty text, or NaN for text that is not a number. */
  parse(text: string): number | null {
    const t = text.trim();
    if (t === '') return null;
    const normalised = t
      .split(this.minus).join('-')
      .replace(/[−‒–]/g, '-') // other minus signs people type
      .replace(/[\s']/g, '') // grouping spaces (\s includes no-break and narrow no-break) / apostrophes
      .split(this.decimal).join('.');
    // Anything else (letters, a second separator) is not a number.
    return /^[-+]?(\d+\.?\d*|\.\d+)$/.test(normalised) ? Number(normalised) : NaN;
  }
}
