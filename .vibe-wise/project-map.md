# Project Map

## Purpose
Next Roll: BJJ practitioners log training sessions and keep a record of what to work on next session.

## Requirements
Confirmed by learner (2026-12-17, planning restart):
- v1 loop: log a session -> write focus items -> see open focus items before next session -> browse past sessions. Stats, streaks, sharing, coaches, gyms deferred.
- Session fields: date, duration (minutes), type from fixed list (Gi, No-Gi, Open Mat, Drilling, Competition), optional notes.
- Focus items have a status: open or done (with completion date); open items carry forward until marked done.
- Home: open focus items, Log session action, quick-add focus item, quick view of last 2-3 sessions with a link to a full History tab.
- Onboarding collects display name, belt color, stripes, optional promotion date.
- v1 is online-only (saves require a connection; clear error + retry).
- Platforms: iOS and Android first; web kept working but not a priority.
Future ideas (learner, not v1): view past focus items, comments on focus items, spawn follow-ups from a focus item.

## Agreed v1 plan (confirmed 2026-12-17, not yet implemented)
- Data model (Supabase Postgres):
  - profiles: id (Clerk user id, text PK), display_name, belt_color (enum), belt_stripes (int 0-4 CHECK), promotion_date (nullable).
  - sessions: id, owner_id (default auth.jwt()->>'sub', FK profiles ON DELETE CASCADE), trained_on (date), duration_minutes, type (enum session_type), notes, created_at.
  - follow_ups: id, owner_id (default + FK as above), session_id (nullable FK sessions ON DELETE SET NULL), body, completed_at (NULL = open), created_at.
  - RLS: own-rows CRUD on all tables; follow_ups may only link to own session.
  - log_session(...) Postgres function, SECURITY INVOKER, inserts session + focus items in one transaction.
- Stack: Supabase native Clerk integration (accessToken = Clerk getToken); SQL migrations in supabase/migrations pushed to hosted project; generated TS types committed; TanStack Query.
- Screens: tabs Home / History / Profile (header avatar removed); Log session full-screen modal; session detail pushed over tabs; onboarding gate when no profile row.
- Account deletion: delete profiles row (cascades) then Clerk user.delete(); confirm modal warns all data is deleted. Needs Clerk "allow users to delete their accounts".
- Build order: 1 Foundation, 2 Onboarding gate, 3 Log session, 4 Home, 5 History/detail, 6 Profile; each verified on device.
- Roles: Claude writes most code; learner manages Clerk/Supabase dashboards and chooses parts to write.
- Later: past focus items view, focus item comments, spawn follow-ups, discard-with-note, local Supabase (learning), Clerk webhook deletion (learning, better setup).

## Components
Implemented (from template, verified):
- `app/_layout.tsx`: root layout; wraps app in `ClerkProvider` (token cache via expo-secure-store), theme, `PortalHost`. Uses `Stack.Protected` guards: auth screens when signed out, `index` when signed in.
- `app/(auth)/*`: sign-in, sign-up (+ verify email), forgot/reset password screens, backed by `components/*-form.tsx`.
- `app/index.tsx`: template home screen (signed-in only). Learner's safe-area padding edit was discarded on purpose (2026-12-17).
- `components/ui/*`: React Native Reusables UI components (NativeWind/Tailwind styling). `popover.tsx` is back to template (learner's FullWindowOverlay edit discarded on purpose).
- `components/user-menu.tsx`: user menu (Clerk user).

Implemented in step 1 (branch `step-1-foundation`, 2026-12-17):
- `supabase/`: CLI project; migration `create_profiles` (belt_color enum, profiles table, RLS own-row policies) pushed to hosted project kpxbuaozwsnlpsspbjas. CLI 3.x needs `--remote` for `db push`.
- `lib/supabase.ts`: single client; `accessToken` = Clerk session token via `getClerkInstance()`.
- `lib/database.types.ts`: generated with `npx supabase gen types typescript --linked`.
- `app/_layout.tsx`: QueryClientProvider inside ClerkProvider.
- `app/index.tsx`: TEMPORARY Supabase connection check (removed in step 2).

Implemented in step 2 (branch `step-2-onboarding`, 2026-12-17):
- `hooks/use-profile.ts`: `useProfile()` (key `['profile', userId]`), returns profile or null.
- `app/_layout.tsx`: gate: signed out -> auth; signed in + pending -> spinner; error -> retry screen; no profile -> `onboarding`; profile -> `index`. Clears query cache when signed out.
- `components/gate-screens.tsx`: spinner and retry screens.
- `components/profile-form.tsx`: reusable profile fields (name, belt buttons, stripes 0-4, optional date via @react-native-community/datetimepicker; hidden on web).
- `app/onboarding.tsx`: inserts profile (no id), invalidates profile query, sign-out link.
Implemented in step 3 (branch `step-3-log-session`, 2026-12-17):
- Migration `create_sessions_and_follow_ups` (pushed): session_type enum; sessions (duration 30-360, notes <= 300, trained_on <= current_date + 1); follow_ups (body 1-200, session_id ON DELETE SET NULL, created_at clock_timestamp()); RLS own rows + follow_ups may only link own session; indexes; `log_session(p_trained_on, p_duration_minutes, p_type, p_notes, p_focus_items)` SECURITY INVOKER, one transaction, returns session id; execute granted to authenticated only.
- `app/log-session.tsx`: full-screen modal form; calls rpc, invalidates sessions + follow-ups keys, closes. TEMPORARY "Log session" button on Home.
- `lib/query-keys.ts` (profile/sessions/followUps keys scoped by user id); `lib/dates.ts` (local date helpers).
Implemented in step 4 (branch `step-4-home`, 2026-12-18):
- `app/(tabs)/_layout.tsx`: bottom tabs Home / History / Profile. Root stack routes signed-in + onboarded users to `(tabs)` and `log-session`.
- `app/(tabs)/index.tsx`: Home: greeting, Log session, Next roll (open focus items oldest first, checkbox, quick add), Recent sessions (last 3, See all -> History), pull to refresh.
- `hooks/use-follow-ups.ts`: useOpenFollowUps, useSetFollowUpCompleted (optimistic, rollback on error, treats 0-row update as failure), useRemoveCompletedAfterDelay (5s), useQuickAddFollowUp.
- `hooks/use-sessions.ts`: useRecentSessions (embedded follow_ups(count)).
- `components/focus-item-row.tsx`, `components/session-row.tsx`, `components/theme-toggle.tsx`, `components/ui/checkbox.tsx`, `lib/sessions.ts` (type labels, duration format).
- `app/(tabs)/history.tsx` placeholder (step 5); `app/(tabs)/profile.tsx` placeholder with Sign out + theme toggle (step 6). Template `app/index.tsx` and `components/user-menu.tsx` removed.
- `components/screen-scroll-view.tsx`: shared form-screen ScrollView padded by real safe-area insets (NativeWind `*-safe` classes did not apply in this setup); used by auth screens and onboarding. Home header offset by `insets.top`.
- Verified: anon read returns [] and anon insert is rejected by RLS. Device check passed: signed-in user sees "connected, no profile yet" (2026-12-17).

## Main Flow
App launch -> ClerkProvider loads session -> signed out? -> (auth) screens -> sign in -> profile check (spinner / retry on error) -> no profile? onboarding -> index (home)
Home -> ? (session logging, focus items: not designed)
App -> Supabase: supabase-js client, Clerk session token as accessToken
Clerk identity -> Supabase data access: Supabase third-party auth (Clerk) verifies token; RLS uses auth.jwt()->>'sub'

## Data and Trust Boundaries
- Auth: Clerk (publishable key in env; session tokens cached in secure store).
- Data store: Supabase intended; schema, ownership rules, and how Clerk identity reaches Supabase (e.g. RLS) are unknown.
- `.env` holds keys and is ignored by `.gitignore` (added in step 1).

## Build and Deployment
- `npm run dev` / `ios` / `android` / `web` (expo start -c).
- Stack: Expo SDK 58 (expo ~58.1.4), React Native 0.88.2, React 19.3.0, @clerk/expo 4.x, TypeScript 6 (upgraded from SDK 56 on branch `worktree-expo-sdk-58`).
- Config: `app.json`, `babel.config.js`, `metro.config.js`, `tailwind.config.js`, `tsconfig.json` (paths `@/*` -> `./*`, no baseUrl), `css.d.ts`.
- Deployment: not specified.

## Unknowns
- Data model for sessions and focus items.
- Clerk <-> Supabase integration approach and access rules.
- App navigation/screens beyond auth and home.
