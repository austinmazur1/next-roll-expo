# Learning Progress

## Pending decision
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

## Auth and data access
- Introduced (Claude explained): public Supabase key; Row Level Security; Clerk JWT passed to Supabase, user id via auth.jwt()->>'sub'.
- Demonstrated: chose Clerk id as profile primary key; stated own-rows-only CRUD as access rule.
- Needs reinforcement: distinction between JWT (session token) and user id claim; cross-owner foreign key references under RLS.

## Tooling and upgrades
- Learner decided: upgrade Expo SDK 56 -> 58 directly (skip a 57 stop); discarded uncommitted Supabase/index/popover changes on purpose before the upgrade.
- Learner did not state a verification plan; Claude ran tsc, expo-doctor, web export and listed device flows to test.
- Implemented (Claude, on branch `worktree-expo-sdk-58`): SDK 58 package alignment, @clerk/expo 3 -> 4 (only breaking changes: Expo 54+ minimum, native Google sign-in moved; app uses useSSO so unaffected), RN 0.88 ref types (`TextInputInstance`), `router.back` wrapped, TS 6 fixes (`baseUrl` removed, `css.d.ts`).
- Introduced (Claude explained): an Expo SDK pins a compatible set of package versions; upgrades move them together.
