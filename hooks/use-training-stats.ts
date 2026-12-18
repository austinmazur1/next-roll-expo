import { todayDateOnly } from '@/lib/dates';
import { queryKeys } from '@/lib/query-keys';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@clerk/expo';
import { useQuery } from '@tanstack/react-query';

export type TrainingStats = {
  sessionsThisWeek: number;
  streakWeeks: number;
  minutesThisMonth: number;
  /** null when the profile has no promotion date. */
  sessionsSincePromotion: number | null;
  totalSessions: number;
};

/**
 * Home's progress numbers, counted in the database (training_stats). We send the
 * device's local date because the database runs in UTC.
 */
export function useTrainingStats() {
  const { userId, isSignedIn } = useAuth();
  const today = todayDateOnly();

  return useQuery({
    // `today` in the key: after midnight the stats are fetched for the new day.
    queryKey: [...queryKeys.trainingStats(userId), today],
    enabled: !!isSignedIn,
    queryFn: async (): Promise<TrainingStats> => {
      const { data, error } = await supabase.rpc('training_stats', { p_today: today }).single();
      if (error) throw error;
      return {
        sessionsThisWeek: data.sessions_this_week,
        streakWeeks: data.streak_weeks,
        minutesThisMonth: data.minutes_this_month,
        // Generated types can't see that this column may be null.
        sessionsSincePromotion: data.sessions_since_promotion as number | null,
        totalSessions: data.total_sessions,
      };
    },
  });
}
