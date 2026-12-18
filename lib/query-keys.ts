/**
 * TanStack Query cache keys, in one place so screens that read data and screens
 * that change it always agree.
 *
 * Every key starts with the Clerk user id's owner scope, so a different user on the
 * same device never sees cached data from the previous one. Invalidating a key also
 * invalidates every longer key that starts with it, e.g. invalidating
 * `sessions(userId)` refreshes `['sessions', userId, 'recent']` too.
 */
type UserId = string | null | undefined;

export const queryKeys = {
  profile: (userId: UserId) => ['profile', userId] as const,
  sessions: (userId: UserId) => ['sessions', userId] as const,
  // Under `sessions`, so logging, editing or deleting a session refreshes the stats too.
  trainingStats: (userId: UserId) => ['sessions', userId, 'stats'] as const,
  followUps: (userId: UserId) => ['follow-ups', userId] as const,
};
