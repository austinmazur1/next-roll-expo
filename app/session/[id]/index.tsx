import { TypeDot } from '@/components/type-dot';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { useDeleteSession } from '@/hooks/use-session-mutations';
import { useSession, type FollowUp } from '@/hooks/use-sessions';
import { formatDateOnly, formatDateOnlyLong, toDateOnly, todayDateOnly } from '@/lib/dates';
import { formatDuration, sessionTypeLabel } from '@/lib/sessions';
import { cn } from '@/lib/utils';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import {
  CircleCheckIcon,
  CircleIcon,
  ClockIcon,
  LightbulbIcon,
  TargetIcon,
  type LucideIcon,
} from 'lucide-react-native';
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

  const { id: sessionId, trained_on, type, duration_minutes, notes, focusItems } = session.data;

  return (
    <>
      {/* The date is big in the header card, so the nav bar holds only Back and Edit. */}
      <Stack.Screen
        options={{
          title: '',
          headerRight: () => (
            <Button
              variant="ghost"
              size="sm"
              onPress={() =>
                router.push({ pathname: '/session/[id]/edit', params: { id: sessionId } })
              }
              accessibilityLabel="Edit session">
              <Text className="text-primary">Edit</Text>
            </Button>
          ),
        }}
      />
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
        {/* Header card: what, when, how long. */}
        <View className="gap-4 rounded-2xl border border-border bg-card p-5">
          <View className="flex-row items-center gap-2">
            <TypeDot type={type} className="size-3" />
            <Text className="text-xs uppercase tracking-widest text-muted-foreground font-semibold">
              {sessionTypeLabel(type)}
            </Text>
          </View>
          <Text variant="h3" className="text-3xl">
            {formatDateOnlyLong(trained_on)}
          </Text>
          <View className="flex-row flex-wrap gap-2">
            <Chip icon={ClockIcon} label={formatDuration(duration_minutes)} />
            <Chip
              icon={TargetIcon}
              label={`${focusItems.length} focus ${focusItems.length === 1 ? 'item' : 'items'}`}
            />
          </View>
        </View>

        {/* The centerpiece: the lesson this session cemented. */}
        <View className="gap-2 rounded-2xl border border-primary/30 bg-primary/10 p-5">
          <View className="flex-row items-center gap-2">
            <Icon as={LightbulbIcon} className="size-4 text-primary" />
            <Text className="text-xs uppercase tracking-widest text-primary font-semibold">
              What I learned
            </Text>
          </View>
          {notes ? (
            <Text className="text-base leading-6">{notes}</Text>
          ) : (
            <Text className="text-muted-foreground">
              Nothing written yet. Tap Edit to add what you learned.
            </Text>
          )}
        </View>

        <View className="gap-3">
          <Text className="text-xs uppercase tracking-widest text-muted-foreground font-semibold">
            Focus items
          </Text>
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
    <View className="flex-row items-start gap-3 rounded-xl border border-border bg-card px-4 py-3.5">
      <Icon
        as={doneOn ? CircleCheckIcon : CircleIcon}
        className={cn('mt-0.5 size-5', doneOn ? 'text-primary' : 'text-muted-foreground')}
      />
      <View className="flex-1 gap-0.5">
        <Text className={cn(doneOn && 'text-muted-foreground line-through')}>{item.body}</Text>
        <Text className="text-xs text-muted-foreground">
          {doneOn
            ? `Done ${doneOn === todayDateOnly() ? 'today' : formatDateOnly(doneOn)}`
            : 'Open'}
        </Text>
      </View>
    </View>
  );
}

/** A small rounded label with an icon, for the header card. */
function Chip({ icon, label }: { icon: LucideIcon; label: string }) {
  return (
    <View className="flex-row items-center gap-1.5 rounded-full bg-muted px-3 py-1.5">
      <Icon as={icon} className="size-3.5 text-muted-foreground" />
      <Text className="text-sm font-medium">{label}</Text>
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
