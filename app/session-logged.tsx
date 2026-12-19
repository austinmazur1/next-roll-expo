import { Enter } from '@/components/enter';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { usePreviousLesson, useSession } from '@/hooks/use-sessions';
import { useTrainingStats } from '@/hooks/use-training-stats';
import { formatDateOnly } from '@/lib/dates';
import { router, useLocalSearchParams } from 'expo-router';
import { CheckIcon, CircleIcon, HistoryIcon, LightbulbIcon } from 'lucide-react-native';
import { ScrollView, View } from 'react-native';
import Animated, { ReduceMotion, ZoomIn } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

// The one flourish in the app: the check springs in. Skipped with Reduce Motion.
const CHECK_ENTER = ZoomIn.springify().damping(12).reduceMotion(ReduceMotion.System);

/**
 * Shown once, right after logging a session (it replaces the log form). It's about
 * the learning, not totals (Home has those):
 *   - Session #N: every log is a small milestone
 *   - this session's lesson, quoted back
 *   - the focus items set for next time
 *   - the last lesson written before this one, recalled to help it stick
 */
export default function SessionLoggedScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const session = useSession(id);
  const previous = usePreviousLesson(session.data);
  const stats = useTrainingStats();

  // Never show a count from before this session: wait for the refetch to finish.
  const sessionNumber = stats.data && !stats.isFetching ? stats.data.totalSessions : undefined;
  const notes = session.data?.notes?.trim();
  const focusItems = session.data?.focusItems ?? [];
  const pastLesson = previous.data?.notes?.trim();

  return (
    <View
      className="flex-1 bg-background"
      style={{ paddingTop: insets.top + 32, paddingBottom: insets.bottom + 16 }}>
      <ScrollView className="flex-1" contentContainerClassName="gap-6 px-6 pb-6">
        <View className="items-center gap-3">
          {/* className goes on the inner View: NativeWind skips Reanimated's Animated.View. */}
          <Animated.View entering={CHECK_ENTER}>
            <View className="size-20 items-center justify-center rounded-full bg-primary">
              <Icon as={CheckIcon} className="size-10 text-primary-foreground" strokeWidth={3} />
            </View>
          </Animated.View>
          <Enter order={2} className="items-center gap-1">
            <Text variant="h1" className="text-3xl">
              Session logged
            </Text>
            <Text className="text-lg text-primary font-heading">
              {sessionNumber !== undefined ? `Session #${sessionNumber}` : ' '}
            </Text>
          </Enter>
        </View>

        <Enter order={4} className="gap-2 rounded-2xl border border-primary/30 bg-primary/10 p-5">
          <Label icon={LightbulbIcon} className="text-primary">
            What I learned
          </Label>
          {session.isPending ? (
            <Text> </Text>
          ) : notes ? (
            <Text className="text-lg leading-7">“{notes}”</Text>
          ) : (
            <Text className="text-muted-foreground">
              No notes this time. You can add what you learned from the session’s page.
            </Text>
          )}
        </Enter>

        {focusItems.length > 0 ? (
          <Enter order={6} className="gap-3">
            <Label icon={CircleIcon}>Next time</Label>
            {focusItems.map((item) => (
              <View key={item.id} className="flex-row items-start gap-3">
                <Icon as={CircleIcon} className="mt-0.5 size-5 text-muted-foreground" />
                <Text className="flex-1">{item.body}</Text>
              </View>
            ))}
          </Enter>
        ) : null}

        {pastLesson && previous.data ? (
          <Enter order={8} className="gap-2 rounded-2xl border border-border bg-card p-5">
            <Label icon={HistoryIcon}>
              {`Last time you learned · ${formatDateOnly(previous.data.trained_on)}`}
            </Label>
            <Text className="leading-6 text-muted-foreground">“{pastLesson}”</Text>
          </Enter>
        ) : null}
      </ScrollView>

      <Enter order={10} className="px-6">
        <Button size="lg" onPress={() => router.back()}>
          <Text>Done</Text>
        </Button>
      </Enter>
    </View>
  );
}

function Label({
  icon,
  className,
  children,
}: {
  icon: typeof CircleIcon;
  className?: string;
  children: string;
}) {
  return (
    <View className="flex-row items-center gap-2">
      <Icon
        as={icon}
        className={className ? `size-4 ${className}` : 'size-4 text-muted-foreground'}
      />
      <Text
        className={`text-xs uppercase tracking-widest font-semibold ${className ?? 'text-muted-foreground'}`}>
        {children}
      </Text>
    </View>
  );
}
