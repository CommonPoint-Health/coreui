# 0044 – Observers, motion and disabled links

Date: 2026-11-22 · Status: accepted

## ResizeObserver

Native `ResizeObserver` is kept behind one library helper, `__observeResize`
(`src/lib/resize-observer.ts`): it skips when the API is missing (SSR, DOM-only tests) and
disconnects on destroy. The CDK's `SharedResizeObserver` was evaluated and not adopted. It sits in
`@angular/cdk/observers/private`, an entry point meant for Angular's own packages, while the
`_IdGenerator` used for IDs (`__uniqueId`, M5 Domain B) is an underscore-marked export
of the public `@angular/cdk/a11y` entry point. Sharing one observer per box type would also not
change any component's behaviour here. All library resize measurements use the helper.

### Why CSS can't replace each observer

Checked per observer (M5 Domain C): neither a container query nor `:has()` covers any of them.

| Component | Measures | Why not CSS |
|---|---|---|
| `CpuiTooltip`, `CpuiPopover` | the overlay box | CDK Overlay positions in script and must be told to reposition; anchor positioning is deferred (decision 0042) |
| `CpuiPaned` | its own size | the position is a public model clamped to the children's minimum sizes (`gtk_paned_allocate`) |
| `CpuiToolbarView` | bar heights; content overflow | `topBarHeight` / `bottomBarHeight` are public signals (CpuiToolbarView properties); overflow sets `tabindex` on the content (WCAG 2.1.1), which CSS can't |
| `CpuiBreakpointBin`, `CpuiPreferencesDialog` | own width | libadwaita conditions and template switching (decision 0029); the dialog's width feeds its view-switcher breakpoint |
| `CpuiFlowBox` | widest child | settled in `phase-1-cleanup.md`: grid can't auto-fill columns sized to content |
| `CpuiClamp` | own size | the eased tightening curve (`adw_clamp_layout_allocate`) needs unit division of the size, not yet in every evergreen browser; the size classes are public classes |
| `CpuiAlertDialogContent` | response buttons | side-by-side needs n × the widest button's natural width; a container query can't read children's widths |
| `CpuiAvatar` | initials text | the initials are scaled to fit the circle; CSS has no fit-to-width text |
| `CpuiBottomSheet` | sheet and bar heights | public `sheetHeight` / `bottomBarHeight` signals; the swipe distance is in px |
| `CpuiHeaderBar` | start / end natural widths | strict centring sizes both sides to the larger one; a `1fr auto 1fr` grid stops centring once one side overflows its track |

## MutationObserver

Direct `MutationObserver` use is replaced by `@angular/cdk/observers` `ContentObserver`.
Text and child mutations are observed through the CDK subscription and cleaned with
`DestroyRef`.

## Motion

Toast and navigation motion no longer read `matchMedia`. Under the `motion` mixin, reduced motion
leaves no animations, so a wait on Web Animations ends at once. Toast settles when
`getAnimations()` is empty. Navigation view and split view wait for the moving page's own
animations (`getAnimations()` on the page, then `finished`) for both slides and a released swipe
settling. The 600 ms fallback timers and the `animationend` / `transitionend` listeners on
`CpuiNavigationPage` are gone. One timer stays, with its reason in the code: after a swipe pops a
routed view, a guard may cancel the navigation, so the slid-out state is cleared after a second if
the stack never changes.

Angular `animate.leave` was evaluated for toast dismissal. It does not replace the existing
`hiding` state, queue, `inert` semantics and live-region removal cleanly without behavior splits,
so toast keeps explicit state and animation-end handling.

## Disabled links

The capture-phase click block is consolidated in the internal `__CpuiDisabledLink` directive.
It activates only for anchors with `aria-disabled="true"` and owns listener setup/removal.
