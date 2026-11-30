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

/** A layout of the view: its template holds `cpui-layout-slot`s (CpuiLayout). */
@Directive({ selector: 'ng-template[cpuiLayout]', exportAs: 'cpuiLayout' })
export class CpuiLayout {
  /** The layout's name (CpuiLayout:name). */
  readonly name = input.required<string>({ alias: 'cpuiLayout' });
  /** @internal */
  readonly template = inject<TemplateRef<unknown>>(TemplateRef);
}

/** A child of the view, shown in the slot with the same id (`<child type="ID">`). */
@Directive({ selector: 'ng-template[cpuiLayoutChild]' })
export class CpuiLayoutChild {
  /** The id of the slot it goes in. */
  readonly id = input.required<string>({ alias: 'cpuiLayoutChild' });
  /** @internal */
  readonly template = inject<TemplateRef<unknown>>(TemplateRef);
}

/**
 * Where a child goes in a layout (CpuiLayoutSlot). Renders as its child alone
 * (`display: contents`); empty when the view has no child with its id.
 */
@Component({
  selector: 'cpui-layout-slot',
  template: '<ng-container #outlet />',
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'cpui-layout-slot', '[attr.data-cpui-slot]': 'slotId()', style: 'display: contents' },
})
export class CpuiLayoutSlot {
  /** The id of the child shown here (CpuiLayoutSlot:id). */
  readonly slotId = input.required<string>();
  /** @internal */
  readonly outlet = viewChild.required('outlet', { read: ViewContainerRef });

  constructor() {
    // Slots are created inside a layout's template, which the view declares: register with it.
    const view = inject<CpuiMultiLayoutView>(forwardRef(() => CpuiMultiLayoutView), { optional: true });
    if (!view) return;
    view.__registerSlot(this);
    inject(DestroyRef).onDestroy(() => view.__unregisterSlot(this));
  }
}

/**
 * Switches between layouts that place the same children differently, e.g. a
 * sidebar beside the content or under it in a bottom bar (CpuiMultiLayoutView).
 *
 * ```html
 * <cpui-multi-layout-view [layoutName]="narrow() ? 'narrow' : 'wide'">
 *   <ng-template cpuiLayout="wide">
 *     <cpui-overlay-split-view>
 *       <div cpuiSplitSidebar><cpui-layout-slot slotId="sidebar" /></div>
 *       <div cpuiSplitContent><cpui-layout-slot slotId="content" /></div>
 *     </cpui-overlay-split-view>
 *   </ng-template>
 *   <ng-template cpuiLayout="narrow">…</ng-template>
 *   <ng-template cpuiLayoutChild="sidebar">…</ng-template>
 *   <ng-template cpuiLayoutChild="content">…</ng-template>
 * </cpui-multi-layout-view>
 * ```
 *
 * Each child is created once and moved between slots (decision 0035): its
 * components keep their state, and focus inside it is restored after a move.
 * A child the current layout has no slot for is kept, out of the document.
 */
@Component({
  selector: 'cpui-multi-layout-view',
  exportAs: 'cpuiMultiLayoutView',
  template: '<ng-container #outlet />',
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'cpui-multi-layout-view', '[attr.data-cpui-layout]': 'currentLayout()?.name() ?? null' },
  styles: '@layer cpui.components { .cpui-multi-layout-view { display: contents; } }',
})
export class CpuiMultiLayoutView {
  private readonly document = inject(DOCUMENT);
  private readonly injector = inject(Injector);
  private readonly outlet = viewChild.required('outlet', { read: ViewContainerRef });

  /** The current layout's name (CpuiMultiLayoutView:layout-name); the first layout when unset. */
  readonly layoutName = model<string | null>(null);

  private readonly layouts = contentChildren(CpuiLayout);
  private readonly children = contentChildren(CpuiLayoutChild);

  /** The layout shown now (CpuiMultiLayoutView:layout). */
  readonly currentLayout = computed(() => {
    const layouts = this.layouts();
    const name = this.layoutName();
    return (name === null ? undefined : layouts.find((l) => l.name() === name)) ?? layouts[0] ?? null;
  });

  private readonly slots = new Set<CpuiLayoutSlot>();
  private readonly childViews = new Map<string, { view: EmbeddedViewRef<unknown>; template: TemplateRef<unknown> }>();
  private shown: CpuiLayout | null = null;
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
  __registerSlot(slot: CpuiLayoutSlot): void {
    this.slots.add(slot);
  }

  /** @internal */
  __unregisterSlot(slot: CpuiLayoutSlot): void {
    this.slots.delete(slot);
  }

  private render(layout: CpuiLayout | null, children: readonly CpuiLayoutChild[]): void {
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
