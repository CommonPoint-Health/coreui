// SPDX-License-Identifier: LGPL-3.0-or-later
// Behaviour modelled on GTK gtk/gtkdroptarget.c and libadwaita src/adw-sidebar.c (drag-motion-activate)
// (LGPL-2.1-or-later), used under LGPL-3.0-or-later.
import { DestroyRef, Directive, booleanAttribute, inject, input, numberAttribute, output, signal } from '@angular/core';

/** What a drop does, as `DataTransfer.dropEffect` (GdkDragAction). */
export type DropEffect = 'copy' | 'move' | 'link';

/** A drop on an `[adwDropTarget]` (GtkDropTarget::drop). */
export interface AdwDropEvent {
  /** The dropped content: read it with `getData(type)` or `files`. */
  dataTransfer: DataTransfer;
  /** The offered types this target accepts, in the order the source offered them. */
  types: readonly string[];
  /** The effect the drop was accepted with. */
  effect: DropEffect;
}

/** Default delay before a hovered item activates during a drag (adw-sidebar.c TIMEOUT_ACTIVATE). */
export const DROP_ACTIVATE_DELAY = 500;

/**
 * A drop target for content dragged with HTML drag and drop (GtkDropTarget):
 * files, text, colours, from this page or another app (decision 0040).
 *
 * ```html
 * <adw-action-row title="Inbox" [adwDropTarget]="['text/uri-list', 'Files']" (dropped)="file($event)" />
 * ```
 *
 * While an accepted drag is over the host it has `data-drop-active` (GTK's
 * `:drop(active)`), styled by the library. `activateDelay` emits
 * `hoverActivate` after the drag rests on the host that long, as GTK
 * activates sidebar items and tabs under a drag. Moving items within a list
 * uses CDK drag-drop instead (decision 0040).
 */
@Directive({
  selector: '[adwDropTarget]',
  exportAs: 'adwDropTarget',
  host: {
    '[attr.data-drop-active]': 'active() ? "" : null',
    '(dragenter)': 'onDragenter($event)',
    '(dragover)': 'onDragover($event)',
    '(dragleave)': 'onDragleave($event)',
    '(drop)': 'onDrop($event)',
  },
})
export class AdwDropTarget {
  /** Accepted `DataTransfer` types (MIME types, or `Files`). Empty: none, the target is off. */
  readonly dropTypes = input<readonly string[], readonly string[] | string | null | undefined>([], {
    alias: 'adwDropTarget',
    transform: (value) => (!value ? [] : typeof value === 'string' ? value.split(/\s+/).filter(Boolean) : value),
  });
  /** The effect a drop has (GdkDragAction). */
  readonly dropEffect = input<DropEffect>('copy');
  /** Turns the target off without removing it. */
  readonly dropDisabled = input(false, { transform: booleanAttribute });
  /** Milliseconds a drag must rest on the host before `hoverActivate`; 0 turns it off. */
  readonly activateDelay = input(0, { transform: numberAttribute });

  /** An accepted drag entered the host. */
  readonly dropEnter = output<DragEvent>();
  /** The drag left the host or ended without a drop on it. */
  readonly dropLeave = output<void>();
  /** Content was dropped. */
  readonly dropped = output<AdwDropEvent>();
  /** A drag rested on the host for `activateDelay` (any drag, accepted or not, as GTK does). */
  readonly hoverActivate = output<void>();

  /** Whether an accepted drag is over the host. */
  readonly active = signal(false);
  private readonly hovering = signal(false);
  // dragenter / dragleave fire for every child crossed; count them to know when the drag really left.
  private depth = 0;
  private timer: ReturnType<typeof setTimeout> | null = null;

  constructor() {
    inject(DestroyRef).onDestroy(() => this.clearTimer());
  }

  /** The offered types this target accepts. */
  private accepted(event: DragEvent): string[] {
    if (this.dropDisabled()) return [];
    const offered = [...(event.dataTransfer?.types ?? [])];
    const wanted = this.dropTypes();
    return offered.filter((type) => wanted.includes(type) || (type === 'Files' && wanted.includes('Files')));
  }

  protected onDragenter(event: DragEvent): void {
    this.depth++;
    if (this.depth === 1) {
      this.hovering.set(true);
      this.startTimer();
    }
    if (this.accepted(event).length === 0) return;
    event.preventDefault();
    if (!this.active()) {
      this.active.set(true);
      this.dropEnter.emit(event);
    }
  }

  protected onDragover(event: DragEvent): void {
    if (this.accepted(event).length === 0) return;
    // Accepting: the default action of dragover is to refuse the drop.
    event.preventDefault();
    if (event.dataTransfer) event.dataTransfer.dropEffect = this.dropEffect();
    if (!this.active()) {
      this.active.set(true);
      this.dropEnter.emit(event);
    }
  }

  protected onDragleave(_event: DragEvent): void {
    this.depth = Math.max(0, this.depth - 1);
    if (this.depth > 0) return;
    this.reset();
  }

  protected onDrop(event: DragEvent): void {
    const types = this.accepted(event);
    const wasActive = this.active();
    this.reset();
    if (types.length === 0 || !event.dataTransfer) return;
    event.preventDefault();
    if (!wasActive) return;
    this.dropped.emit({ dataTransfer: event.dataTransfer, types, effect: this.dropEffect() });
  }

  private reset(): void {
    this.depth = 0;
    this.clearTimer();
    this.hovering.set(false);
    if (this.active()) {
      this.active.set(false);
      this.dropLeave.emit();
    }
  }

  private startTimer(): void {
    this.clearTimer();
    const delay = this.activateDelay();
    if (delay <= 0) return;
    this.timer = setTimeout(() => {
      this.timer = null;
      if (this.hovering()) this.hoverActivate.emit();
    }, delay);
  }

  private clearTimer(): void {
    if (this.timer !== null) clearTimeout(this.timer);
    this.timer = null;
  }
}
