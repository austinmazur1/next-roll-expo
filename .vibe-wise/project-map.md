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

## Components
Implemented (from template, verified):
- `app/_layout.tsx`: root layout; wraps app in `ClerkProvider` (token cache via expo-secure-store), theme, `PortalHost`. Uses `Stack.Protected` guards: auth screens when signed out, `index` when signed in.
- `app/(auth)/*`: sign-in, sign-up (+ verify email), forgot/reset password screens, backed by `components/*-form.tsx`.
- `app/index.tsx`: template home screen (signed-in only). Learner's safe-area padding edit was discarded on purpose (2026-12-17).
- `components/ui/*`: React Native Reusables UI components (NativeWind/Tailwind styling). `popover.tsx` is back to template (learner's FullWindowOverlay edit discarded on purpose).
- `components/user-menu.tsx`: user menu (Clerk user).

Not installed:
- `@supabase/supabase-js` was removed when the learner discarded uncommitted changes (2026-12-17). `EXPO_PUBLIC_SUPABASE_URL` / `EXPO_PUBLIC_SUPABASE_KEY` may still be in `.env`. No Supabase client code.

## Main Flow
App launch -> ClerkProvider loads session -> signed out? -> (auth) screens -> sign in -> index (home)
Home -> ? (session logging, focus items: not designed)
App -> Supabase: ? (not connected)
Clerk identity -> Supabase data access: ? (not designed)

## Data and Trust Boundaries
- Auth: Clerk (publishable key in env; session tokens cached in secure store).
- Data store: Supabase intended; schema, ownership rules, and how Clerk identity reaches Supabase (e.g. RLS) are unknown.
- `.env` holds keys; `.gitignore` only ignores `.env*.local`, so `.env` is currently untracked but not ignored.

## Build and Deployment
- `npm run dev` / `ios` / `android` / `web` (expo start -c).
- Stack: Expo SDK 58 (expo ~58.1.4), React Native 0.88.2, React 19.3.0, @clerk/expo 4.x, TypeScript 6 (upgraded from SDK 56 on branch `worktree-expo-sdk-58`).
- Config: `app.json`, `babel.config.js`, `metro.config.js`, `tailwind.config.js`, `tsconfig.json` (paths `@/*` -> `./*`, no baseUrl), `css.d.ts`.
- Deployment: not specified.

## Unknowns
- Data model for sessions and focus items.
- Clerk <-> Supabase integration approach and access rules.
- App navigation/screens beyond auth and home.
