import type { Tables } from '@/lib/database.types';
import { queryKeys } from '@/lib/query-keys';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@clerk/expo';
import { useQuery } from '@tanstack/react-query';

export type SessionSummary = Pick<
  Tables<'sessions'>,
  'id' | 'trained_on' | 'duration_minutes' | 'type'
> & { focusItemCount: number };

const RECENT_LIMIT = 3;

/** The user's most recent sessions (newest first) for Home's quick view. */
export function useRecentSessions() {
  const { userId, isSignedIn } = useAuth();

  return useQuery({
    queryKey: [...queryKeys.sessions(userId), 'recent'] as const,
    queryFn: async (): Promise<SessionSummary[]> => {
      const { data, error } = await supabase
        .from('sessions')
        // `follow_ups(count)` asks PostgREST for the number of related focus items
        // instead of the rows themselves (RLS still applies).
        .select('id, trained_on, duration_minutes, type, follow_ups(count)')
        .order('trained_on', { ascending: false })
        .order('created_at', { ascending: false })
        .limit(RECENT_LIMIT);
      if (error) throw error;
      return data.map(({ follow_ups, ...session }) => ({
        ...session,
        focusItemCount: follow_ups[0]?.count ?? 0,
      }));
    },
    enabled: !!isSignedIn,
  });
}
