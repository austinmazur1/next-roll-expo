# Learning Progress

## Pending decision
- 2026-12-17: Learner restarted planning from the top (grilling format, Claude gives a recommended answer per question). Round 1 (requirements) confirmed; see project-map Requirements. Data model items below remain tentative and are being revisited in round 2.
- Round 2 confirmed (2026-12-17): follow_ups status derived from completed_at only (no status column); session delete -> follow_ups.session_id ON DELETE SET NULL (supersedes earlier CASCADE; open items carry forward); sessions.trained_on is date-only; save session + focus items via one Postgres function (SECURITY INVOKER, RLS applies) in one transaction; onboarded = profile row exists (no isOnboarded flag; no profile -> onboarding); v1 includes edit/delete session, edit focus item text, mark done + reopen; no schema for future features. Fixed lists: learner chose Postgres enums (session_type, belt_color); stripes int 0-4 CHECK.
- Round 3 confirmed (2026-12-17): tabs Home, History, Profile (learner added Profile tab; avatar behavior open); Log session is a full-screen modal; session detail pushed over tabs; log form is one screen, focus items optional (0..n); Supabase native Clerk third-party auth (accessToken = Clerk getToken, RLS uses auth.jwt()->>'sub'); owner_id defaults to auth.jwt()->>'sub' in DB, app never sends it; schema as SQL migrations in supabase/migrations via Supabase CLI; TanStack Query for data fetching/caching.
- Round 4 confirmed (2026-12-17): remove header avatar, Profile tab is the only entry (view/edit profile reusing onboarding form, sign out, delete account); delete account in v1 with confirm modal warning all data is deleted (mechanism pending round 5); build order: foundation -> onboarding gate -> log session -> home -> history/detail -> profile; develop against hosted Supabase with `supabase db push` (learner wants to revisit local Supabase as a learning topic later); generated TS types committed and regenerated per migration; for now Claude writes most code, learner manages Clerk/Supabase dashboards and will say which parts to write.
- Round 5 confirmed (2026-12-17): delete account = app deletes profiles row first (sessions/follow_ups owner_id FK -> profiles ON DELETE CASCADE), then Clerk user.delete(); Clerk webhook + Edge Function deletion kept as a later learning topic/better setup. Learner confirmed the full v1 plan (see project-map "Agreed v1 plan"). Planning complete. Step 1 Foundation implemented and verified on device (2026-12-17); Step 2 onboarding gate: learner designed it (check profile in layout guard + spinner; retry screen on error, never onboarding, to avoid duplicate/overwrite profile; invalidate profile query after save so guard refetches). Implemented on branch step-2-onboarding (2026-12-17). Device: profile saved and guard moved to Home; safe-area layout confirmed. Airplane-mode retry not reported. Step 3 log session: learner decided one call with session + optional focus items, invalidate session/focus queries then close; duration 30-360 min (changed from 60 after Claude flagged it would block real short sessions); no future dates; notes max 300; focus item text min/max (Claude proposed 1-200, accepted). Claude proposed two-layer date rule (app stops at local today; DB CHECK trained_on <= current_date + 1 because DB is UTC and cannot trust client), accepted. Implemented on branch step-3-log-session (2026-12-17). Device: session with two focus items saved, rows verified in Table Editor. Step 4 Home: learner chose optimistic done with crossout + Undo, item leaves list after a few seconds (5s proposed, accepted), on failure show error and (Claude added) roll back the cache; open items ordered oldest first (learner reasoning: oldest still needs taking care of); viewing past focus items deferred to v1.1 after Claude flagged it was scoped out in round 1. Implemented on branch step-4-home (2026-12-18). Device: all step 4 flows worked. Learner then proposed a countdown bar on completed items so users know they will disappear; implemented (Reanimated, shares COMPLETED_VISIBLE_MS). PR #6 merged.
- Step 5 design (2026-12-18, learner): History uses infinite scroll now; editing a session can add/remove/reword its focus items; edit sends the COMPLETE desired list (learner: form is small) and the function diffs it; done focus items appear in the edit form and the edit form is the only place to restore them; delete offers 'session only' (items become quick adds) or 'session + its focus items'; learner wants React Hook Form + Zod for the session form. Claude flagged edit and delete both need a single-transaction Postgres function (update_session, delete_session). Split: 5a History + read-only detail (implemented on step-5-history 2026-12-18; verified on device); 5b RHF/Zod session form + edit + delete implemented on branch step-5b-edit-delete (2026-12-18): update_session (complete list, rejects foreign ids, keeps completed_at, restores) and delete_session pushed; lib/session-schema.ts (Zod), components/session-form.tsx (RHF + useFieldArray, itemId to avoid RHF id key), edit modal, Edit/Delete on detail with native 3-choice alert. Device: all flows worked; detail screen safe area fixed with contentInsetAdjustmentBehavior=automatic (iOS translucent header).
- Future idea (learner): discard a focus item by marking it done with a note.
- Decision: Data model — how follow_ups represents origin (session vs quick add) and delete behavior when a session is deleted. Stage: awaiting reasoning.
- Learner decisions so far (not yet confirmed as final design):
  - follow_ups: one row per focus item; many items can tie to one session or be quick adds; session-linked items navigate back to session details.
  - Remove sessions.follow_ups (relationship owned by follow_ups).
  - Profile rank flattened: belt_color, belt_stripes, promotion_date (last promotion only; no history, to avoid backfill burden).
  - sessions.time_trained in minutes.
  - follow_ups.session_id nullable FK; NULL = quick add; no separate origin column (learner chose derive over CHECK).
  - ON DELETE CASCADE on follow_ups.session_id (learner kept CASCADE after SET NULL was offered).
  - Proposed by Claude (not decided): UI warning before deleting a session with focus items.
  - profiles.id = Clerk user id (text). owner_id is text Clerk user id (learner said "token"; Claude clarified it's the sub claim, not the JWT).
  - RLS: each user has full CRUD on only their own rows in all tables.
  - follow_ups insert/update policy must also verify linked session (if not NULL) is owned by requester (learner's idea; Claude noted it goes in the RLS policy check).
  - owner_id is FK to profiles.id; profile row created during onboarding.
  - Requirement: log a session and add focus items in the same form.
- Now awaiting reasoning: how to save session + follow-ups (learner floated two-step UI; Claude presented options: two-step UI, one form two requests, client-generated UUID, Postgres function/RPC transaction). Also: is isOnboarded redundant if profile row is created at end of onboarding; handling signed-in users with no profile.

## Data modeling
- Introduced (Claude explained): rows + foreign keys vs jsonb columns; single ownership of a relationship; Clerk ids as owner identity; nullable FKs and ON DELETE CASCADE/SET NULL/RESTRICT.
- Demonstrated: identified three entities independently; reasoned one-row-per-item enables per-item updates and links back to sessions; removed duplicated relationship; chose flattened rank and weighed promotion-history cost (user backfill) vs need; applied ON DELETE to a concrete failure mode (navigation to a deleted session).
- Introduced: redundant columns within a row can disagree; CHECK constraints.
- Demonstrated: recognized origin column was redundant with nullable session_id and removed it.
- Needs reinforcement: foreign keys — learner reported not knowing what they are; Claude explained primary vs foreign key, referential integrity, delete rules, creation order (using session_id example).
- Demonstrated: applied FK creation order on own to identify session+follow-ups same-form problem.
- Introduced: transactions / atomicity; options for multi-row saves via Supabase.

## Client data and caching
- Introduced (Claude explained): optimistic updates (update cache first, roll back on error).
- Demonstrated: chose optimistic + user-visible error; reasoned about list ordering from the user's goal.

## Auth and data access
- Demonstrated (step 2): distinguished query error ('unknown') from 'no profile' and chose a retry screen; applied cache invalidation to move from onboarding to home.
- Corrected: a duplicate insert is rejected by the primary key (not an overwrite) unless it's an upsert.
- Introduced (Claude explained): public Supabase key; Row Level Security; Clerk JWT passed to Supabase, user id via auth.jwt()->>'sub'.
- Demonstrated: chose Clerk id as profile primary key; stated own-rows-only CRUD as access rule.
- Needs reinforcement: distinction between JWT (session token) and user id claim; cross-owner foreign key references under RLS.

## Tooling and upgrades
- Learner decided: upgrade Expo SDK 56 -> 58 directly (skip a 57 stop); discarded uncommitted Supabase/index/popover changes on purpose before the upgrade.
- Learner did not state a verification plan; Claude ran tsc, expo-doctor, web export and listed device flows to test.
- Implemented (Claude, on branch `worktree-expo-sdk-58`): SDK 58 package alignment, @clerk/expo 3 -> 4 (only breaking changes: Expo 54+ minimum, native Google sign-in moved; app uses useSSO so unaffected), RN 0.88 ref types (`TextInputInstance`), `router.back` wrapped, TS 6 fixes (`baseUrl` removed, `css.d.ts`).
- Introduced (Claude explained): an Expo SDK pins a compatible set of package versions; upgrades move them together.
