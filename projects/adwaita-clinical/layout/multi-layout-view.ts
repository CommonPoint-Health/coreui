// SPDX-License-Identifier: LGPL-3.0-or-later
// Derived from libadwaita src/adw-multi-layout-view.c, src/adw-layout.c and src/adw-layout-slot.c
// (LGPL-2.1-or-later), used under LGPL-3.0-or-later.
import { DOCUMENT } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  Directive,
  type EmbeddedViewRef,
  Injector,
  TemplateRef,
  ViewContainerRef,
  ViewEncapsulation,
  computed,
  contentChildren,
  effect,
  forwardRef,
  inject,
  input,
  model,
  untracked,
  viewChild,
} from '@angular/core';

/** A layout of the view: its template holds `adw-layout-slot`s (AdwLayout). */
@Directive({ selector: 'ng-template[adwLayout]', exportAs: 'adwLayout' })
export class AdwLayout {
  /** The layout's name (AdwLayout:name). */
  readonly name = input.required<string>({ alias: 'adwLayout' });
  /** @internal */
  readonly template = inject<TemplateRef<unknown>>(TemplateRef);
}

/** A child of the view, shown in the slot with the same id (`<child type="ID">`). */
@Directive({ selector: 'ng-template[adwLayoutChild]' })
export class AdwLayoutChild {
  /** The id of the slot it goes in. */
  readonly id = input.required<string>({ alias: 'adwLayoutChild' });
  /** @internal */
  readonly template = inject<TemplateRef<unknown>>(TemplateRef);
}

/**
 * Where a child goes in a layout (AdwLayoutSlot). Renders as its child alone
 * (`display: contents`); empty when the view has no child with its id.
 */
@Component({
  selector: 'adw-layout-slot',
  template: '<ng-container #outlet />',
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'adw-layout-slot', '[attr.data-ac-slot]': 'slotId()', style: 'display: contents' },
})
export class AdwLayoutSlot {
  /** The id of the child shown here (AdwLayoutSlot:id). */
  readonly slotId = input.required<string>();
  /** @internal */
  readonly outlet = viewChild.required('outlet', { read: ViewContainerRef });

  constructor() {
    // Slots are created inside a layout's template, which the view declares: register with it.
    const view = inject<AdwMultiLayoutView>(forwardRef(() => AdwMultiLayoutView), { optional: true });
    if (!view) return;
    view.__registerSlot(this);
    inject(DestroyRef).onDestroy(() => view.__unregisterSlot(this));
  }
}

/**
 * Switches between layouts that place the same children differently, e.g. a
 * sidebar beside the content or under it in a bottom bar (AdwMultiLayoutView).
 *
 * ```html
 * <adw-multi-layout-view [layoutName]="narrow() ? 'narrow' : 'wide'">
 *   <ng-template adwLayout="wide">
 *     <adw-overlay-split-view>
 *       <div adwSplitSidebar><adw-layout-slot slotId="sidebar" /></div>
 *       <div adwSplitContent><adw-layout-slot slotId="content" /></div>
 *     </adw-overlay-split-view>
 *   </ng-template>
 *   <ng-template adwLayout="narrow">…</ng-template>
 *   <ng-template adwLayoutChild="sidebar">…</ng-template>
 *   <ng-template adwLayoutChild="content">…</ng-template>
 * </adw-multi-layout-view>
 * ```
 *
 * Each child is created once and moved between slots (decision 0035): its
 * components keep their state, and focus inside it is restored after a move.
 * A child the current layout has no slot for is kept, out of the document.
 */
@Component({
  selector: 'adw-multi-layout-view',
  exportAs: 'adwMultiLayoutView',
  template: '<ng-container #outlet />',
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'adw-multi-layout-view', '[attr.data-ac-layout]': 'currentLayout()?.name() ?? null' },
  styles: '@layer adw.components { .adw-multi-layout-view { display: contents; } }',
})
export class AdwMultiLayoutView {
  private readonly document = inject(DOCUMENT);
  private readonly injector = inject(Injector);
  private readonly outlet = viewChild.required('outlet', { read: ViewContainerRef });

  /** The current layout's name (AdwMultiLayoutView:layout-name); the first layout when unset. */
  readonly layoutName = model<string | null>(null);

  private readonly layouts = contentChildren(AdwLayout);
  private readonly children = contentChildren(AdwLayoutChild);

  /** The layout shown now (AdwMultiLayoutView:layout). */
  readonly currentLayout = computed(() => {
    const layouts = this.layouts();
    const name = this.layoutName();
    return (name === null ? undefined : layouts.find((l) => l.name() === name)) ?? layouts[0] ?? null;
  });

  private readonly slots = new Set<AdwLayoutSlot>();
  private readonly childViews = new Map<string, { view: EmbeddedViewRef<unknown>; template: TemplateRef<unknown> }>();
  private shown: AdwLayout | null = null;
  private layoutView: EmbeddedViewRef<unknown> | null = null;

  constructor() {
    effect(() => {
      const layout = this.currentLayout();
      const children = this.children();
      untracked(() => this.render(layout, children));
    });
    inject(DestroyRef).onDestroy(() => {
      for (const { view } of this.childViews.values()) view.destroy();
      this.childViews.clear();
    });
  }

  /** The child view for `id`, if the view has that child (adw_multi_layout_view_get_child). */
  getChild(id: string): EmbeddedViewRef<unknown> | null {
    return this.childViews.get(id)?.view ?? null;
  }

  /** @internal */
  __registerSlot(slot: AdwLayoutSlot): void {
    this.slots.add(slot);
  }

  /** @internal */
  __unregisterSlot(slot: AdwLayoutSlot): void {
    this.slots.delete(slot);
  }

  private render(layout: AdwLayout | null, children: readonly AdwLayoutChild[]): void {
    const focused = this.focusedChild();

    // Take every child out of the slot it is in (kept alive), then swap the layout.
    for (const slot of this.slots) {
      const outlet = slot.outlet();
      while (outlet.length) outlet.detach(0);
    }
    if (layout !== this.shown) {
      this.layoutView?.destroy();
      this.layoutView = null;
      this.slots.clear();
      this.shown = layout;
      if (layout) this.layoutView = this.outlet().createEmbeddedView(layout.template);
      // Slots are queried after their view's first check.
      this.layoutView?.detectChanges();
    }

    // Children removed from the template are destroyed; new ones are created once.
    const ids = new Set(children.map((c) => c.id()));
    for (const [id, entry] of this.childViews) {
      const current = children.find((c) => c.id() === id);
      if (!ids.has(id) || current?.template !== entry.template) {
        entry.view.destroy();
        this.childViews.delete(id);
      }
    }
    for (const child of children) {
      if (this.childViews.has(child.id())) continue;
      const view = child.template.createEmbeddedView({}, this.injector);
      this.childViews.set(child.id(), { view, template: child.template });
    }

    // Put each child in the slot with its id (the first, if a layout repeats one).
    for (const slot of this.slots) {
      const entry = this.childViews.get(slot.slotId());
      const outlet = slot.outlet();
      if (!entry || outlet.length || entry.view.rootNodes.some((n: Node) => n.isConnected)) continue;
      outlet.insert(entry.view);
    }

    if (focused?.isConnected) {
      // afterRender is too late for a key that is still being handled; refocus now.
      focused.focus({ preventScroll: true });
    }
  }

  /** The focused element, when it is inside one of the children. */
  private focusedChild(): HTMLElement | null {
    const active = this.document.activeElement;
    if (!(active instanceof HTMLElement)) return null;
    for (const { view } of this.childViews.values()) {
      if (view.rootNodes.some((n: Node) => n === active || n.contains(active))) return active;
    }
    return null;
  }
}
