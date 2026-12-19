import { Enter } from '@/components/enter';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { useSession } from '@/hooks/use-sessions';
import { useTrainingStats } from '@/hooks/use-training-stats';
import { router, useLocalSearchParams } from 'expo-router';
import { CheckIcon, LightbulbIcon } from 'lucide-react-native';
import { View } from 'react-native';
import Animated, { ReduceMotion, ZoomIn } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

// The one flourish in the app: the check springs in. Skipped with Reduce Motion.
const CHECK_ENTER = ZoomIn.springify().damping(12).reduceMotion(ReduceMotion.System);

/**
 * Shown once, right after logging a session (it replaces the log form).
 * Quotes the lesson back and shows progress, to make the moment land:
 * "I cemented what I learned, and I'm progressing."
 */
export default function SessionLoggedScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const session = useSession(id);
  const stats = useTrainingStats();

  // Never show numbers from before this session: wait for the refetch to finish.
  const fresh = stats.data && !stats.isFetching ? stats.data : undefined;
  const notes = session.data?.notes?.trim();
  const focusCount = session.data?.focusItems.length ?? 0;

  return (
    <View
      className="flex-1 justify-between bg-background px-6"
      style={{ paddingTop: insets.top + 48, paddingBottom: insets.bottom + 24 }}>
      <View className="gap-8">
        <View className="items-center gap-4">
          {/* className goes on the inner View: NativeWind skips Reanimated's Animated.View. */}
          <Animated.View entering={CHECK_ENTER}>
            <View className="size-20 items-center justify-center rounded-full bg-primary">
              <Icon as={CheckIcon} className="size-10 text-primary-foreground" strokeWidth={3} />
            </View>
          </Animated.View>
          <Enter order={2}>
            <Text variant="h1" className="text-3xl">
              Session logged
            </Text>
          </Enter>
        </View>

        <Enter order={4} className="gap-2 rounded-2xl border border-primary/30 bg-primary/10 p-5">
          <View className="flex-row items-center gap-2">
            <Icon as={LightbulbIcon} className="size-4 text-primary" />
            <Text className="text-xs uppercase tracking-widest text-primary font-semibold">
              What I learned
            </Text>
          </View>
          {session.isPending ? (
            <Text className="text-muted-foreground"> </Text>
          ) : notes ? (
            <Text className="text-lg leading-7">“{notes}”</Text>
          ) : (
            <Text className="text-muted-foreground">
              {focusCount > 0
                ? `${plural(focusCount, 'focus item')} set for next time.`
                : 'No notes this time. You can add what you learned from the session’s page.'}
            </Text>
          )}
        </Enter>

        <Enter order={6} className="flex-row gap-2">
          <Stat
            value={fresh ? String(fresh.sessionsSincePromotion ?? fresh.totalSessions) : undefined}
            label={
              fresh && fresh.sessionsSincePromotion === null ? 'Sessions logged' : 'Since promotion'
            }
          />
          <Stat value={fresh ? `${fresh.streakWeeks} wk` : undefined} label="Streak" />
        </Enter>
      </View>

      <Enter order={8}>
        <Button size="lg" onPress={() => router.back()}>
          <Text>Done</Text>
        </Button>
      </Enter>
    </View>
  );
}

function Stat({ value, label }: { value: string | undefined; label: string }) {
  return (
    <View
      className="flex-1 gap-0.5 rounded-xl border border-border bg-card p-4"
      accessible
      accessibilityLabel={`${label}: ${value ?? 'loading'}`}>
      <Text className="text-3xl font-heading">{value ?? '–'}</Text>
      <Text className="text-[11px] uppercase tracking-wider text-muted-foreground font-semibold">
        {label}
      </Text>
    </View>
  );
}

function plural(count: number, word: string) {
  return `${count} ${count === 1 ? word : `${word}s`}`;
}
