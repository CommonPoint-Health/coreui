// SPDX-License-Identifier: LGPL-3.0-or-later
import { DestroyRef, Directive, ElementRef, afterNextRender, inject } from '@angular/core';

/** Blocks activation of a disabled anchor that cannot use the native `disabled` attribute. */
@Directive({
  selector: 'a[cpui-button], a[cpui-link], a[cpui-card]',
})
export class CpuiDisabledLink {
  constructor() {
    const el = inject<ElementRef<HTMLAnchorElement>>(ElementRef).nativeElement;
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => {
      const block = (event: Event) => {
        if (el.getAttribute('aria-disabled') !== 'true') return;
        event.preventDefault();
        event.stopImmediatePropagation();
      };
      el.addEventListener('click', block, { capture: true });
      destroyRef.onDestroy(() => el.removeEventListener('click', block, { capture: true }));
    });
  }
}
