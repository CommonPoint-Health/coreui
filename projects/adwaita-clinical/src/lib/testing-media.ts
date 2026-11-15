// SPDX-License-Identifier: LGPL-3.0-or-later
// Internal test helper: a MediaMatcher whose queries the test controls.
import { MediaMatcher } from '@angular/cdk/layout';

export class FakeMediaMatcher {
  private readonly lists = new Map<string, FakeMediaQueryList>();
  /** Queries that match; changing it calls listeners. */
  matching = new Set<string>();

  matchMedia(query: string): MediaQueryList {
    let list = this.lists.get(query);
    if (!list) {
      list = new FakeMediaQueryList(query, () => this.matching.has(query));
      this.lists.set(query, list);
    }
    return list as unknown as MediaQueryList;
  }

  set(query: string, matches: boolean): void {
    if (matches) this.matching.add(query);
    else this.matching.delete(query);
    this.lists.get(query)?.emit();
  }
}

class FakeMediaQueryList {
  private readonly listeners = new Set<(e: { matches: boolean; media: string }) => void>();
  constructor(
    readonly media: string,
    private readonly test: () => boolean,
  ) {}
  get matches(): boolean {
    return this.test();
  }
  addListener(l: (e: { matches: boolean; media: string }) => void): void {
    this.listeners.add(l);
  }
  removeListener(l: (e: { matches: boolean; media: string }) => void): void {
    this.listeners.delete(l);
  }
  addEventListener(_: string, l: (e: { matches: boolean; media: string }) => void): void {
    this.listeners.add(l);
  }
  removeEventListener(_: string, l: (e: { matches: boolean; media: string }) => void): void {
    this.listeners.delete(l);
  }
  emit(): void {
    for (const l of this.listeners) l({ matches: this.matches, media: this.media });
  }
}

export function provideFakeMedia(fake: FakeMediaMatcher) {
  return { provide: MediaMatcher, useValue: fake };
}
