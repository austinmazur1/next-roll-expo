import type { Tables } from '@/lib/database.types';
import { queryKeys } from '@/lib/query-keys';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@clerk/expo';
import { useInfiniteQuery, useQuery } from '@tanstack/react-query';

export type Session = Tables<'sessions'>;
export type FollowUp = Tables<'follow_ups'>;

export type SessionSummary = Pick<Session, 'id' | 'trained_on' | 'duration_minutes' | 'type'> & {
  focusItemCount: number;
};

export type SessionDetail = Session & { focusItems: FollowUp[] };

const RECENT_LIMIT = 3;
const HISTORY_PAGE_SIZE = 20;

// `follow_ups(count)` asks PostgREST for the number of related focus items instead
// of the rows themselves (RLS still applies).
const SUMMARY_COLUMNS = 'id, trained_on, duration_minutes, type, follow_ups(count)';

type SummaryRow = Omit<SessionSummary, 'focusItemCount'> & { follow_ups: { count: number }[] };

function toSummary({ follow_ups, ...session }: SummaryRow): SessionSummary {
  return { ...session, focusItemCount: follow_ups[0]?.count ?? 0 };
}

/**
 * Newest first. Ties on the same day fall back to creation time, then id, so the
 * order is identical on every request: page 2 always continues where page 1 ended.
 */
function sessionsNewestFirst() {
  return supabase
    .from('sessions')
    .select(SUMMARY_COLUMNS)
    .order('trained_on', { ascending: false })
    .order('created_at', { ascending: false })
    .order('id', { ascending: false });
}

/** The user's most recent sessions for Home's quick view. */
export function useRecentSessions() {
  const { userId, isSignedIn } = useAuth();

  return useQuery({
    queryKey: [...queryKeys.sessions(userId), 'recent'] as const,
    queryFn: async (): Promise<SessionSummary[]> => {
      const { data, error } = await sessionsNewestFirst().limit(RECENT_LIMIT);
      if (error) throw error;
      return data.map(toSummary);
    },
    enabled: !!isSignedIn,
  });
}

/**
 * All sessions, one page of HISTORY_PAGE_SIZE at a time (infinite scroll).
 * `pageParam` is the page number; page n covers rows n*20 .. n*20+19.
 * A page shorter than the page size means there's nothing after it.
 */
export function useSessionHistory() {
  const { userId, isSignedIn } = useAuth();

  return useInfiniteQuery({
    queryKey: [...queryKeys.sessions(userId), 'history'] as const,
    initialPageParam: 0,
    queryFn: async ({ pageParam }): Promise<SessionSummary[]> => {
      const from = pageParam * HISTORY_PAGE_SIZE;
      const { data, error } = await sessionsNewestFirst().range(from, from + HISTORY_PAGE_SIZE - 1);
      if (error) throw error;
      return data.map(toSummary);
    },
    getNextPageParam: (lastPage, _allPages, lastPageParam) =>
      lastPage.length < HISTORY_PAGE_SIZE ? undefined : lastPageParam + 1,
    enabled: !!isSignedIn,
  });
}

/**
 * One session with all of its focus items (open and done), oldest item first.
 * Returns null if the session doesn't exist (or isn't the user's: RLS hides it).
 */
export function useSession(id: string | undefined) {
  const { userId, isSignedIn } = useAuth();

  return useQuery({
    queryKey: [...queryKeys.sessions(userId), 'detail', id] as const,
    queryFn: async (): Promise<SessionDetail | null> => {
      const { data, error } = await supabase
        .from('sessions')
        .select('*, follow_ups(*)')
        .eq('id', id!)
        .order('created_at', { referencedTable: 'follow_ups', ascending: true })
        .maybeSingle();
      if (error) throw error;
      if (!data) return null;
      const { follow_ups, ...session } = data;
      return { ...session, focusItems: follow_ups };
    },
    enabled: !!isSignedIn && !!id,
  });
}

export type PastLesson = Pick<Session, 'id' | 'trained_on' | 'notes'>;

/**
 * The most recent lesson ("What I learned") from BEFORE the given session, for the
 * recall on the Session logged screen. Skips sessions without notes, so it's the
 * last lesson actually written down. "Before" = earlier date, or the same date
 * but created earlier. Null if there isn't one yet.
 */
export function usePreviousLesson(session: Session | null | undefined) {
  const { userId, isSignedIn } = useAuth();

  return useQuery({
    queryKey: [...queryKeys.sessions(userId), 'previous-lesson', session?.id] as const,
    queryFn: async (): Promise<PastLesson | null> => {
      const { trained_on, created_at } = session!;
      const { data, error } = await supabase
        .from('sessions')
        .select('id, trained_on, notes')
        .not('notes', 'is', null)
        .neq('notes', '')
        // created_at is quoted: timestamps contain characters PostgREST treats as syntax.
        .or(
          `trained_on.lt.${trained_on},and(trained_on.eq.${trained_on},created_at.lt."${created_at}")`
        )
        .order('trained_on', { ascending: false })
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
    enabled: !!isSignedIn && !!session,
  });
}
