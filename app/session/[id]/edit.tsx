import { SessionForm } from '@/components/session-form';
import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { useUpdateSession } from '@/hooks/use-session-mutations';
import { useSession, type SessionDetail } from '@/hooks/use-sessions';
import { haptics } from '@/lib/haptics';
import type { SessionFormInput } from '@/lib/session-schema';
import { router, useLocalSearchParams } from 'expo-router';
import * as React from 'react';
import { ActivityIndicator, View } from 'react-native';

/**
 * Full-screen modal: edit a session and its COMPLETE list of focus items.
 * Done items appear here (and only here) so they can be restored.
 * Saves with one call to `update_session` (one transaction).
 */
export default function EditSessionScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const session = useSession(id);

  if (session.isPending) {
    return (
      <View className="flex-1 items-center justify-center bg-background">
        <ActivityIndicator />
      </View>
    );
  }

  if (session.isError || !session.data) {
    return (
      <View className="flex-1 items-center justify-center gap-4 bg-background p-6">
        <Text className="text-center text-muted-foreground">
          {session.isError ? 'Couldn’t load this session.' : 'This session no longer exists.'}
        </Text>
        <Button variant="outline" onPress={() => router.back()}>
          <Text>Go back</Text>
        </Button>
      </View>
    );
  }

  // Rendered only once data exists, so the form's default values are complete.
  return <EditForm session={session.data} />;
}

function EditForm({ session }: { session: SessionDetail }) {
  const updateSession = useUpdateSession(session.id);

  // Computed once from the loaded session; the form owns the values from here on.
  const [defaultValues] = React.useState<SessionFormInput>(() => ({
    trainedOn: session.trained_on,
    duration: String(session.duration_minutes),
    type: session.type,
    notes: session.notes ?? '',
    focusItems: session.focusItems.map((item) => ({
      itemId: item.id,
      body: item.body,
      completed: !!item.completed_at,
    })),
  }));

  return (
    <SessionForm
      title="Edit session"
      defaultValues={defaultValues}
      submitLabel="Save changes"
      isSubmitting={updateSession.isPending}
      submitError={updateSession.error?.message ?? null}
      onSubmit={(values) =>
        updateSession.mutate(values, {
          onSuccess: () => {
            haptics.saved();
            router.back();
          },
        })
      }
      onCancel={() => router.back()}
    />
  );
}
