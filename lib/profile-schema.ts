import type { Enums } from '@/lib/database.types';
import { todayDateOnly } from '@/lib/dates';
import { z } from 'zod';

/**
 * The profile form's rules, mirroring the database (profiles CHECK constraints and
 * the belt_color enum) so users see friendly messages. The database still enforces them.
 */
export type BeltColor = Enums<'belt_color'>;

export const BELTS: { value: BeltColor; label: string }[] = [
  { value: 'white', label: 'White' },
  { value: 'blue', label: 'Blue' },
  { value: 'purple', label: 'Purple' },
  { value: 'brown', label: 'Brown' },
  { value: 'black', label: 'Black' },
];

export const STRIPES = [0, 1, 2, 3, 4];

const BELT_VALUES = BELTS.map((b) => b.value) as [BeltColor, ...BeltColor[]];

export const profileFormSchema = z.object({
  display_name: z
    .string()
    .trim()
    .min(1, 'Enter your name.')
    .max(50, 'Keep your name under 50 characters.'),
  belt_color: z.enum(BELT_VALUES),
  belt_stripes: z.number().int().min(0).max(4),
  // 'YYYY-MM-DD' or null (optional).
  promotion_date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .refine((date) => date <= todayDateOnly(), 'Your promotion can’t be in the future.')
    .nullable(),
});

export type ProfileFormInput = z.input<typeof profileFormSchema>;
/** Validated values, ready to insert/update in `profiles` (column names match). */
export type ProfileFormValues = z.output<typeof profileFormSchema>;

export function beltLabel(belt: BeltColor) {
  return BELTS.find((b) => b.value === belt)?.label ?? belt;
}
