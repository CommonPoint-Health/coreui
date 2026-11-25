// SPDX-License-Identifier: LGPL-3.0-or-later
import { DOCUMENT, Injectable, effect, inject, signal } from '@angular/core';
import { FONT_STORAGE } from './preference-storage';
import { setRootAttribute } from './root-attribute';

/**
 * `adwaita` (the document font: Adwaita Sans, or the Sass `$brand-font-family`
 * when the app sets one; default) or `opendyslexic` (CLAUDE.md §8a, decision 0052).
 */
export type DocumentFont = 'adwaita' | 'opendyslexic';
const FONTS: readonly DocumentFont[] = ['adwaita', 'opendyslexic'];

/**
 * The user's document font. Sets `data-ac-font` on `<html>` (which swaps
 * `--document-font-family`; monospace stays Adwaita Mono) and saves the
 * choice through FONT_STORAGE (localStorage by default).
 */
@Injectable({ providedIn: 'root' })
export class FontService {
  private readonly document = inject(DOCUMENT);
  private readonly storage = inject(FONT_STORAGE);

  readonly font = signal<DocumentFont>('adwaita');

  constructor() {
    effect(() => setRootAttribute(this.document, 'data-ac-font', this.font()));
  }

  /** Sets and saves the font. */
  async setFont(font: DocumentFont): Promise<void> {
    this.font.set(font);
    await this.storage.set('font', font);
  }

  /** Loads the saved font, if any (called by provideAdwaitaClinical at startup). */
  async restore(): Promise<void> {
    const saved = await this.storage.get('font');
    if (saved && (FONTS as readonly string[]).includes(saved)) this.font.set(saved as DocumentFont);
  }
}
