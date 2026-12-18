import type { Tables } from '@/lib/database.types';
import { queryKeys } from '@/lib/query-keys';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@clerk/expo';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import * as React from 'react';

export type FollowUp = Tables<'follow_ups'>;

/** How long a just-completed item stays (crossed out, with Undo) before leaving the list. */
export const COMPLETED_VISIBLE_MS = 5000;

function openFollowUpsKey(userId: string | null | undefined) {
  return [...queryKeys.followUps(userId), 'open'] as const;
}

/**
 * Open focus items (completed_at is null), OLDEST first: the item you've been
 * putting off longest is at the top. Items saved together keep the order they
 * were added (created_at uses clock_timestamp()).
 */
export function useOpenFollowUps() {
  const { userId, isSignedIn } = useAuth();

  return useQuery({
    queryKey: openFollowUpsKey(userId),
    queryFn: async (): Promise<FollowUp[]> => {
      const { data, error } = await supabase
        .from('follow_ups')
        .select('*')
        .is('completed_at', null)
        .order('created_at', { ascending: true });
      if (error) throw error;
      return data;
    },
    enabled: !!isSignedIn,
  });
}

/**
 * Mark a focus item done or reopen it (Undo), OPTIMISTICALLY:
 * 1. onMutate: update the cached list right away (crossed out / not), remembering
 *    the previous list.
 * 2. mutationFn: save to Supabase.
 * 3. onError: put the previous list back, so the screen never shows a state the
 *    database doesn't have. The screen shows an error banner from `isError`.
 */
export function useSetFollowUpCompleted() {
  const { userId } = useAuth();
  const queryClient = useQueryClient();
  const key = openFollowUpsKey(userId);

  return useMutation({
    mutationFn: async ({ id, completed }: { id: string; completed: boolean }) => {
      const { data, error } = await supabase
        .from('follow_ups')
        .update({ completed_at: completed ? new Date().toISOString() : null })
        .eq('id', id)
        .select('id');
      if (error) throw error;
      // If RLS hides the row (or it was deleted), the update matches 0 rows and
      // Supabase returns no error. Treat that as a failure so we roll back.
      if (data.length !== 1) throw new Error('Focus item not found');
    },
    onMutate: async ({ id, completed }) => {
      // Stop an in-flight refetch from overwriting our optimistic change.
      await queryClient.cancelQueries({ queryKey: key });
      const previous = queryClient.getQueryData<FollowUp[]>(key);
      queryClient.setQueryData<FollowUp[]>(key, (items) =>
        items?.map((item) =>
          item.id === id
            ? { ...item, completed_at: completed ? new Date().toISOString() : null }
            : item
        )
      );
      return { previous };
    },
    onError: (_error, _variables, context) => {
      if (context?.previous) queryClient.setQueryData(key, context.previous);
    },
  });
}

/**
 * Removes completed (crossed-out) items from the open list once they've been
 * visible for COMPLETED_VISIBLE_MS. Undo within that window cancels the removal.
 * Only the cached list changes: the database already has completed_at set.
 */
export function useRemoveCompletedAfterDelay(items: FollowUp[] | undefined) {
  const { userId } = useAuth();
  const queryClient = useQueryClient();
  const timers = React.useRef(new Map<string, ReturnType<typeof setTimeout>>());

  React.useEffect(() => {
    const key = openFollowUpsKey(userId);
    const completedIds = new Set((items ?? []).filter((i) => i.completed_at).map((i) => i.id));

    // Start a timer for each newly completed item.
    for (const id of completedIds) {
      if (timers.current.has(id)) continue;
      timers.current.set(
        id,
        setTimeout(() => {
          timers.current.delete(id);
          queryClient.setQueryData<FollowUp[]>(key, (list) =>
            list?.filter((item) => !(item.id === id && item.completed_at))
          );
        }, COMPLETED_VISIBLE_MS)
      );
    }
    // Cancel timers for items that were reopened (Undo) or are gone.
    for (const [id, timer] of timers.current) {
      if (!completedIds.has(id)) {
        clearTimeout(timer);
        timers.current.delete(id);
      }
    }
  }, [items, userId, queryClient]);

  // Leaving the screen clears timers; they restart when the screen comes back.
  React.useEffect(() => {
    const current = timers.current;
    return () => {
      for (const timer of current.values()) clearTimeout(timer);
      current.clear();
    };
  }, []);
}

/** Quick add: a focus item not tied to a session. Not optimistic: waits for the new id. */
export function useQuickAddFollowUp() {
  const { userId } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (body: string) => {
      // No owner_id or session_id: the database fills in the owner; null session = quick add.
      const { error } = await supabase.from('follow_ups').insert({ body });
      if (error) throw error;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.followUps(userId) }),
  });
}
