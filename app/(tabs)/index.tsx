import { BeltBar } from '@/components/belt-bar';
import { FocusItemRow } from '@/components/focus-item-row';
import { SessionRow } from '@/components/session-row';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { useTrainingStats, type TrainingStats } from '@/hooks/use-training-stats';
import { formatTodayLong } from '@/lib/dates';
import { Enter } from '@/components/enter';
import { formatDuration } from '@/lib/sessions';
import { PlusIcon } from 'lucide-react-native';
import { Input } from '@/components/ui/input';
import { Text } from '@/components/ui/text';
import {
  useOpenFollowUps,
  useQuickAddFollowUp,
  useRemoveCompletedAfterDelay,
  useSetFollowUpCompleted,
} from '@/hooks/use-follow-ups';
import { useProfile } from '@/hooks/use-profile';
import { useRecentSessions } from '@/hooks/use-sessions';
import { cn } from '@/lib/utils';
import { Link } from 'expo-router';
import * as React from 'react';
import { ActivityIndicator, RefreshControl, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const FOCUS_ITEM_MAX = 200;

export default function HomeScreen() {
  const insets = useSafeAreaInsets();
  const { data: profile } = useProfile();
  const followUps = useOpenFollowUps();
  const sessions = useRecentSessions();
  const stats = useTrainingStats();
  const [refreshing, setRefreshing] = React.useState(false);

  async function onRefresh() {
    setRefreshing(true);
    await Promise.all([followUps.refetch(), sessions.refetch(), stats.refetch()]);
    setRefreshing(false);
  }

  return (
    <ScrollView
      className="flex-1 bg-background"
      contentContainerClassName="gap-8 px-4 pb-8"
      contentContainerStyle={{ paddingTop: insets.top + 16 }}
      keyboardShouldPersistTaps="handled"
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}>
      {/* Each block fades up once, a beat after the one above (lib/motion). */}
      <Enter order={0} className="gap-1">
        <Text className="text-xs uppercase tracking-widest text-muted-foreground font-semibold">
          {formatTodayLong()}
        </Text>
        <Text variant="h3" className="text-3xl">
          {profile ? `Ready to roll, ${profile.display_name}` : 'Ready to roll'}
        </Text>
      </Enter>

      {profile ? (
        <Enter order={1} className="gap-2">
          <BeltBar belt={profile.belt_color} stripes={profile.belt_stripes} />
          <BeltProgress stats={stats.data} />
        </Enter>
      ) : null}

      <Enter order={2} className="flex-row gap-2">
        <StatTile value={stats.data?.sessionsThisWeek} label="This week" />
        <StatTile value={stats.data ? `${stats.data.streakWeeks} wk` : undefined} label="Streak" />
        <StatTile
          value={stats.data ? formatDuration(stats.data.minutesThisMonth) : undefined}
          label="Mat time"
          hint="this month"
        />
      </Enter>

      <Enter order={3}>
        <Link href="/log-session" asChild>
          <Button size="lg">
            <Icon as={PlusIcon} className="size-5 text-primary-foreground" />
            <Text>Log session</Text>
          </Button>
        </Link>
      </Enter>

      <Enter order={4}>
        <FocusSection query={followUps} />
      </Enter>
      <Enter order={5}>
        <RecentSessionsSection query={sessions} />
      </Enter>
    </ScrollView>
  );
}

// ─── Progress: belt line and stat tiles ──────────────────────────────────────

/** The line under the belt: progress since the last promotion. */
function BeltProgress({ stats }: { stats: TrainingStats | undefined }) {
  if (!stats) {
    return <Text className="text-sm text-muted-foreground"> </Text>;
  }

  if (stats.sessionsSincePromotion === null) {
    return (
      <View className="gap-0.5">
        <Text className="text-sm text-muted-foreground">
          {plural(stats.totalSessions, 'session')} logged
        </Text>
        <Link href="/edit-profile" asChild>
          <Text className="text-xs text-muted-foreground underline">
            Add your promotion date in Profile
          </Text>
        </Link>
      </View>
    );
  }

  return (
    <Text className="text-sm text-muted-foreground">
      {plural(stats.sessionsSincePromotion, 'session')} since your last promotion
    </Text>
  );
}

/** One number on Home. Shows a dash while loading or if the stats couldn't load. */
function StatTile({
  value,
  label,
  hint,
}: {
  value: string | number | undefined;
  label: string;
  hint?: string;
}) {
  return (
    <View
      className="flex-1 gap-0.5 rounded-xl border border-border bg-card p-3"
      accessible
      accessibilityLabel={`${label}${hint ? ` ${hint}` : ''}: ${value ?? 'loading'}`}>
      <Text className="text-xl font-heading" numberOfLines={1} adjustsFontSizeToFit>
        {value ?? '–'}
      </Text>
      <Text className="text-[11px] uppercase tracking-wider text-muted-foreground font-semibold">
        {label}
      </Text>
    </View>
  );
}

function plural(count: number, word: string) {
  return `${count} ${count === 1 ? word : `${word}s`}`;
}

// ─── Next roll: open focus items ─────────────────────────────────────────────

function FocusSection({ query }: { query: ReturnType<typeof useOpenFollowUps> }) {
  const setCompleted = useSetFollowUpCompleted();
  useRemoveCompletedAfterDelay(query.data);

  return (
    <View className="gap-3">
      <Text variant="large">Next roll</Text>

      {setCompleted.isError ? (
        <View className="flex-row items-center justify-between gap-2 rounded-md border border-destructive px-3 py-2">
          <Text className="flex-1 text-sm text-destructive">
            Couldn't update that focus item. Try again.
          </Text>
          <Button variant="ghost" size="sm" onPress={() => setCompleted.reset()}>
            <Text>Dismiss</Text>
          </Button>
        </View>
      ) : null}

      {query.isPending ? (
        <ActivityIndicator />
      ) : query.isError ? (
        <LoadError onRetry={() => query.refetch()} />
      ) : query.data.length === 0 ? (
        <Text className="text-muted-foreground">
          Nothing to focus on yet. Add one below, or log a session.
        </Text>
      ) : (
        query.data.map((item) => (
          <FocusItemRow
            key={item.id}
            item={item}
            onToggle={(completed) => setCompleted.mutate({ id: item.id, completed })}
          />
        ))
      )}

      <QuickAdd />
    </View>
  );
}

function QuickAdd() {
  const quickAdd = useQuickAddFollowUp();
  const [draft, setDraft] = React.useState('');

  function onAdd() {
    const body = draft.trim();
    if (body.length === 0 || quickAdd.isPending) return;
    quickAdd.mutate(body, { onSuccess: () => setDraft('') });
  }

  return (
    <View className="gap-1.5">
      <View className="flex-row gap-2">
        <Input
          className="flex-1"
          value={draft}
          onChangeText={setDraft}
          placeholder="Add a focus item"
          maxLength={FOCUS_ITEM_MAX}
          editable={!quickAdd.isPending}
          returnKeyType="done"
          onSubmitEditing={onAdd}
          submitBehavior="submit"
        />
        <Button
          variant="outline"
          onPress={onAdd}
          disabled={quickAdd.isPending}
          className={cn(quickAdd.isPending && 'opacity-50')}>
          <Text>{quickAdd.isPending ? 'Adding…' : 'Add'}</Text>
        </Button>
      </View>
      {quickAdd.isError ? (
        <Text className="text-sm text-destructive">Couldn't add that. Try again.</Text>
      ) : null}
    </View>
  );
}

// ─── Recent sessions ─────────────────────────────────────────────────────────

function RecentSessionsSection({ query }: { query: ReturnType<typeof useRecentSessions> }) {
  return (
    <View className="gap-3">
      <View className="flex-row items-center justify-between">
        <Text variant="large">Recent sessions</Text>
        <Link href="/history" asChild>
          <Button variant="link" size="sm" className="px-0">
            <Text>See all</Text>
          </Button>
        </Link>
      </View>

      {query.isPending ? (
        <ActivityIndicator />
      ) : query.isError ? (
        <LoadError onRetry={() => query.refetch()} />
      ) : query.data.length === 0 ? (
        <Text className="text-muted-foreground">Log your first session to see it here.</Text>
      ) : (
        query.data.map((session) => <SessionRow key={session.id} session={session} />)
      )}
    </View>
  );
}

function LoadError({ onRetry }: { onRetry: () => void }) {
  return (
    <View className="flex-row items-center justify-between gap-2">
      <Text className="flex-1 text-sm text-muted-foreground">
        Couldn't load. Check your connection.
      </Text>
      <Button variant="outline" size="sm" onPress={onRetry}>
        <Text>Retry</Text>
      </Button>
    </View>
  );
}
