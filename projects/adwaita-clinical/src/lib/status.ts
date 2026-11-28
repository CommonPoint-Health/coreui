// SPDX-License-Identifier: LGPL-3.0-or-later

/**
 * A contextual status colour (decision 0068): libadwaita's semantic colours
 * plus the two clinical urgency levels. Components that take one set the
 * matching libadwaita style class (`.success`, `.warning`, `.error`, and
 * `.urgent` / `.critical`), which makes the status colours stand in for the
 * accent.
 *
 * - `success`, `warning`, `error`: as in libadwaita; `error` is for failures
 *   and validation.
 * - `urgent` (orange): clinically important, needs attention soon.
 * - `critical` (pink): clinically important, needs attention now.
 */
export type StatusVariant = 'success' | 'warning' | 'error' | 'urgent' | 'critical';

/**
 * Internal. The status class a field shows: `error` while its control is
 * invalid (validation always wins), otherwise its `variant`, or none.
 */
export function __statusClass(invalid: boolean, variant: StatusVariant | null | undefined): StatusVariant | '' {
  return invalid ? 'error' : (variant ?? '');
}

/** Every status, in order of increasing urgency. */
export const STATUS_VARIANTS: readonly StatusVariant[] = ['success', 'warning', 'error', 'urgent', 'critical'];

/** Internal, for harnesses: the status class an element shows, or null. */
export async function __readStatus(el: { hasClass(name: string): Promise<boolean> }): Promise<StatusVariant | null> {
  for (const v of STATUS_VARIANTS) if (await el.hasClass(v)) return v;
  return null;
}

/** Internal. The icon each status shows (AdwToast and AdwBanner), as `adwaita-clinical/icon` names. */
export const __STATUS_ICONS = {
  success: 'circle-check-symbolic',
  warning: 'dialog-warning-symbolic',
  error: 'dialog-error-symbolic',
  urgent: 'alarm-clock-symbolic',
  critical: 'dialog-error-symbolic',
} as const satisfies Record<StatusVariant, string>;

/** Internal. The spoken name of a status, read before the message. */
export function __statusLabel(variant: StatusVariant): string {
  switch (variant) {
    case 'success':
      return $localize`:@@adw.status.success:Success`;
    case 'warning':
      return $localize`:@@adw.status.warning:Warning`;
    case 'error':
      return $localize`:@@adw.status.error:Error`;
    case 'urgent':
      return $localize`:@@adw.status.urgent:Urgent`;
    case 'critical':
      return $localize`:@@adw.status.critical:Critical`;
  }
}
