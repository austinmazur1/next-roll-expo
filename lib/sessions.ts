import type { Enums } from '@/lib/database.types';

export type SessionType = Enums<'session_type'>;

/** Display labels for the session_type enum, in the order shown in pickers. */
export const SESSION_TYPES: { value: SessionType; label: string }[] = [
  { value: 'gi', label: 'Gi' },
  { value: 'no_gi', label: 'No-Gi' },
  { value: 'open_mat', label: 'Open Mat' },
  { value: 'drilling', label: 'Drilling' },
  { value: 'competition', label: 'Competition' },
];

/**
 * One color per session type, for the dots in lists. A dot always sits next to the
 * type's label, so color is never the only way to tell types apart.
 */
export const SESSION_TYPE_COLORS: Record<SessionType, string> = {
  gi: '#3B82F6', // blue
  no_gi: '#D946EF', // fuchsia
  open_mat: '#EAB308', // amber
  drilling: '#94A3B8', // slate
  competition: '#EF4444', // red
};

export function sessionTypeLabel(type: SessionType) {
  return SESSION_TYPES.find((t) => t.value === type)?.label ?? type;
}

/** 90 -> "1h 30m", 60 -> "1h", 45 -> "45m" */
export function formatDuration(minutes: number) {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h === 0) return `${m}m`;
  return m === 0 ? `${h}h` : `${h}h ${m}m`;
}
