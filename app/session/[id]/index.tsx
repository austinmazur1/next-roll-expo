import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { useDeleteSession } from '@/hooks/use-session-mutations';
import { useSession, type FollowUp } from '@/hooks/use-sessions';
import { formatDateOnly, toDateOnly, todayDateOnly } from '@/lib/dates';
import { formatDuration, sessionTypeLabel } from '@/lib/sessions';
import { TypeDot } from '@/components/type-dot';
import { cn } from '@/lib/utils';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { ActivityIndicator, Alert, Platform, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

/**
 * One session and its focus items (open and done), with Edit and Delete.
 * Focus items are changed (and done ones restored) only through Edit.
 */
export default function SessionDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const session = useSession(id);
  const deleteSession = useDeleteSession(id);

  function onDelete(deleteFocusItems: boolean) {
    deleteSession.mutate({ deleteFocusItems }, { onSuccess: () => router.back() });
  }

  function confirmDelete() {
    const message = 'This can’t be undone.';
    if (Platform.OS === 'web') {
      // The browser's confirm box has only OK/Cancel: web deletes just the session.
      if (window.confirm(`Delete this session? ${message} Its focus items will be kept.`)) {
        onDelete(false);
      }
      return;
    }
    Alert.alert('Delete this session?', message, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete session only', onPress: () => onDelete(false) },
      {
        text: 'Delete session and focus items',
        style: 'destructive',
        onPress: () => onDelete(true),
      },
    ]);
  }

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
        // iOS: the native header is translucent and overlaps scroll content, so let
        // iOS inset the content below it (and above the home indicator).
        contentInsetAdjustmentBehavior="automatic"
        contentContainerClassName="gap-8 px-4 pt-4"
        // iOS already adds the bottom inset (above); Android needs it added here.
        contentContainerStyle={{
          paddingBottom: (Platform.OS === 'ios' ? 0 : insets.bottom) + 32,
        }}>
        <View className="gap-1">
          <View className="flex-row items-center gap-2.5">
            <TypeDot type={type} className="size-3" />
            <Text variant="h3">{sessionTypeLabel(type)}</Text>
          </View>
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

        <View className="gap-2">
          {deleteSession.isError ? (
            <Text className="text-sm text-destructive">
              Couldn’t delete this session. Try again.
            </Text>
          ) : null}
          <Button
            onPress={() =>
              router.push({ pathname: '/session/[id]/edit', params: { id: session.data!.id } })
            }>
            <Text>Edit session</Text>
          </Button>
          <Button
            variant="ghost"
            onPress={confirmDelete}
            disabled={deleteSession.isPending}
            className={cn(deleteSession.isPending && 'opacity-50')}>
            <Text className="text-destructive">
              {deleteSession.isPending ? 'Deleting…' : 'Delete session'}
            </Text>
          </Button>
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
