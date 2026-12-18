import type { ProfileFormValues } from '@/lib/profile-schema';
import { queryKeys } from '@/lib/query-keys';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@clerk/expo';
import { useMutation, useQueryClient } from '@tanstack/react-query';

/** Update the signed-in user's profile row, then refresh the cached profile. */
export function useUpdateProfile() {
  const { userId } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (values: ProfileFormValues) => {
      const { data, error } = await supabase
        .from('profiles')
        .update(values)
        .eq('id', userId!)
        .select('id');
      if (error) throw error;
      // 0 rows (RLS hid it, or it's gone) returns no error: treat it as a failure.
      if (data.length !== 1) throw new Error('Profile not found');
    },
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.profile(userId) }),
        // The promotion date changes "sessions since promotion".
        queryClient.invalidateQueries({ queryKey: queryKeys.trainingStats(userId) }),
      ]),
  });
}
