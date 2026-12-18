import type { SessionFormOutput } from '@/lib/session-schema';
import { queryKeys } from '@/lib/query-keys';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@clerk/expo';
import { useMutation, useQueryClient } from '@tanstack/react-query';

/**
 * Log, edit and delete sessions. Each calls ONE Postgres function, so the session
 * and its focus items always change together (a single transaction) or not at all.
 * Afterwards every cached session and focus item list is refreshed: Home, History
 * and session detail all read from keys under these two prefixes.
 */
function useRefreshSessionData() {
  const { userId } = useAuth();
  const queryClient = useQueryClient();

  return () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: queryKeys.sessions(userId) }),
      queryClient.invalidateQueries({ queryKey: queryKeys.followUps(userId) }),
    ]);
}

export function useLogSession() {
  const refresh = useRefreshSessionData();

  return useMutation({
    mutationFn: async (values: SessionFormOutput) => {
      const { data, error } = await supabase.rpc('log_session', {
        p_trained_on: values.trainedOn,
        p_duration_minutes: values.duration,
        p_type: values.type,
        p_notes: values.notes.trim() || undefined,
        p_focus_items: values.focusItems.map((item) => item.body),
      });
      if (error) throw error;
      return data; // the new session's id
    },
    onSuccess: refresh,
  });
}

export function useUpdateSession(sessionId: string) {
  const refresh = useRefreshSessionData();

  return useMutation({
    mutationFn: async (values: SessionFormOutput) => {
      const { error } = await supabase.rpc('update_session', {
        p_session_id: sessionId,
        p_trained_on: values.trainedOn,
        p_duration_minutes: values.duration,
        p_type: values.type,
        p_notes: values.notes.trim() || undefined,
        // The complete list. The database diffs it against the session's items.
        p_focus_items: values.focusItems.map((item) => ({
          id: item.itemId,
          body: item.body,
          completed: item.completed,
        })),
      });
      if (error) throw error;
    },
    onSuccess: refresh,
  });
}

export function useDeleteSession(sessionId: string) {
  const refresh = useRefreshSessionData();

  return useMutation({
    mutationFn: async ({ deleteFocusItems }: { deleteFocusItems: boolean }) => {
      const { error } = await supabase.rpc('delete_session', {
        p_session_id: sessionId,
        p_delete_focus_items: deleteFocusItems,
      });
      if (error) throw error;
    },
    // Refresh in the background (not awaited) so the screen can navigate away at
    // once, instead of refetching the deleted session and briefly showing "not found".
    onSuccess: () => {
      void refresh();
    },
  });
}
