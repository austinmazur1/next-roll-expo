import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { useSession, type FollowUp } from '@/hooks/use-sessions';
import { formatDateOnly, toDateOnly, todayDateOnly } from '@/lib/dates';
import { formatDuration, sessionTypeLabel } from '@/lib/sessions';
import { cn } from '@/lib/utils';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { ActivityIndicator, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

/**
 * Read-only view of one session and its focus items (open and done).
 * Edit and Delete are added in step 5b.
 */
export default function SessionDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const session = useSession(id);

  if (session.isPending) {
    return (
      <View className="flex-1 items-center justify-center bg-background">
        <ActivityIndicator />
      </View>
    );
  }

  if (session.isError) {
    return (
      <CenteredMessage message="Couldn't load this session.">
        <Button variant="outline" onPress={() => session.refetch()}>
          <Text>Retry</Text>
        </Button>
      </CenteredMessage>
    );
  }

  if (!session.data) {
    return (
      <CenteredMessage message="This session no longer exists.">
        <Button variant="outline" onPress={() => router.back()}>
          <Text>Go back</Text>
        </Button>
      </CenteredMessage>
    );
  }

  const { trained_on, type, duration_minutes, notes, focusItems } = session.data;
  const dateLabel = trained_on === todayDateOnly() ? 'Today' : formatDateOnly(trained_on);

  return (
    <>
      <Stack.Screen options={{ title: dateLabel }} />
      <ScrollView
        className="flex-1 bg-background"
        contentContainerClassName="gap-8 px-4 pt-4"
        contentContainerStyle={{ paddingBottom: insets.bottom + 32 }}>
        <View className="gap-1">
          <Text variant="h3">{sessionTypeLabel(type)}</Text>
          <Text className="text-muted-foreground">
            {formatDateOnly(trained_on)} · {formatDuration(duration_minutes)}
          </Text>
        </View>

        {notes ? (
          <View className="gap-1.5">
            <Text variant="large">Notes</Text>
            <Text>{notes}</Text>
          </View>
        ) : null}

        <View className="gap-3">
          <Text variant="large">Focus items</Text>
          {focusItems.length === 0 ? (
            <Text className="text-muted-foreground">No focus items from this session.</Text>
          ) : (
            focusItems.map((item) => <ReadOnlyFocusItem key={item.id} item={item} />)
          )}
        </View>
      </ScrollView>
    </>
  );
}

function ReadOnlyFocusItem({ item }: { item: FollowUp }) {
  const doneOn = item.completed_at ? toDateOnly(new Date(item.completed_at)) : null;

  return (
    <View className="gap-0.5 rounded-md border border-border px-3 py-3">
      <Text className={cn(doneOn && 'text-muted-foreground line-through')}>{item.body}</Text>
      <Text className="text-xs text-muted-foreground">
        {doneOn ? `Done ${doneOn === todayDateOnly() ? 'today' : formatDateOnly(doneOn)}` : 'Open'}
      </Text>
    </View>
  );
}

function CenteredMessage({ message, children }: { message: string; children: React.ReactNode }) {
  return (
    <View className="flex-1 items-center justify-center gap-4 bg-background p-6">
      <Text className="text-center text-muted-foreground">{message}</Text>
      {children}
    </View>
  );
}
