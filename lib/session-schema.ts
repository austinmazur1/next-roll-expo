import { todayDateOnly } from '@/lib/dates';
import { SESSION_TYPES, type SessionType } from '@/lib/sessions';
import { z } from 'zod';

/**
 * The session form's rules, in one place. They mirror the database CHECK
 * constraints (sessions_duration_range, sessions_notes_length,
 * follow_ups_body_length) so users see friendly messages instead of database
 * errors. The database still enforces them: the app can't be trusted alone.
 */
export const DURATION_MIN = 30;
export const DURATION_MAX = 360;
export const NOTES_MAX = 300;
export const FOCUS_ITEM_MAX = 200;

const SESSION_TYPE_VALUES = SESSION_TYPES.map((t) => t.value) as [SessionType, ...SessionType[]];

export const focusItemBodySchema = z
  .string()
  .trim()
  .min(1, 'Focus items can’t be empty.')
  .max(FOCUS_ITEM_MAX, `Keep focus items under ${FOCUS_ITEM_MAX} characters.`);

export const sessionFormSchema = z.object({
  // 'YYYY-MM-DD'. Plain string comparison works for this format. The precise
  // "not in the future" rule uses the device's local date (see sessions_trained_on_not_future).
  trainedOn: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Pick a date.')
    .refine((date) => date <= todayDateOnly(), 'You can’t log a session in the future.'),

  // Typed into a text field, so it arrives as a string and leaves as a number.
  duration: z
    .string()
    .trim()
    .regex(/^\d+$/, `Enter ${DURATION_MIN}–${DURATION_MAX} minutes.`)
    .transform(Number)
    .pipe(
      z
        .number()
        .int()
        .min(DURATION_MIN, `Enter ${DURATION_MIN}–${DURATION_MAX} minutes.`)
        .max(DURATION_MAX, `Enter ${DURATION_MIN}–${DURATION_MAX} minutes.`)
    ),

  // Starts empty (null) when logging, so the user must choose.
  type: z
    .enum(SESSION_TYPE_VALUES)
    .nullable()
    .refine((type) => type !== null, 'Pick a session type.')
    .transform((type) => type as SessionType),

  notes: z.string().max(NOTES_MAX, `Keep notes under ${NOTES_MAX} characters.`),

  // The COMPLETE list of the session's focus items. `itemId` is the database id
  // (null for items added in this form). It isn't called `id` because React Hook
  // Form's useFieldArray reserves `id` for its own row keys.
  focusItems: z.array(
    z.object({
      itemId: z.string().nullable(),
      body: focusItemBodySchema,
      completed: z.boolean(),
    })
  ),
});

/** What the form holds while editing (e.g. duration as text, type possibly null). */
export type SessionFormInput = z.input<typeof sessionFormSchema>;
/** What the form produces after validation (duration as a number, type set). */
export type SessionFormOutput = z.output<typeof sessionFormSchema>;

export function emptySessionForm(): SessionFormInput {
  return { trainedOn: todayDateOnly(), duration: '', type: null, notes: '', focusItems: [] };
}
