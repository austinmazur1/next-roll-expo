import type { Tables } from '@/lib/database.types';
import { queryKeys } from '@/lib/query-keys';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@clerk/expo';
import { useQuery } from '@tanstack/react-query';

export type Profile = Tables<'profiles'>;

/**
 * The signed-in user's profile row, or `null` if they haven't onboarded yet.
 *
 * Three outcomes, which the root layout guard turns into screens:
 * - pending: still loading            -> spinner
 * - error:   request failed           -> retry screen (NOT onboarding: the user
 *            may already have a profile, and a second insert would be rejected)
 * - success: Profile or null          -> home or onboarding
 *
 * No `.eq('id', userId)` filter is needed: row level security only returns the
 * caller's own row.
 */
export function useProfile() {
  const { userId, isSignedIn } = useAuth();

  return useQuery({
    queryKey: queryKeys.profile(userId),
    queryFn: async (): Promise<Profile | null> => {
      const { data, error } = await supabase.from('profiles').select('*').maybeSingle();
      if (error) throw error;
      return data;
    },
    enabled: !!isSignedIn,
  });
}
