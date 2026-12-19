import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Text } from '@/components/ui/text';
import { COMPLETED_VISIBLE_MS, type FollowUp } from '@/hooks/use-follow-ups';
import { haptics } from '@/lib/haptics';
import { cn } from '@/lib/utils';
import * as React from 'react';
import { Pressable, View } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

/**
 * One focus item with a checkbox. Completed items are crossed out, offer Undo,
 * and show a countdown bar until they leave the list.
 */
export function FocusItemRow({
  item,
  onToggle,
}: {
  item: FollowUp;
  onToggle: (completed: boolean) => void;
}) {
  const done = !!item.completed_at;

  function toggle(completed: boolean) {
    // A light tap only when ticking done, not on undo.
    if (completed) haptics.ticked();
    onToggle(completed);
  }

  return (
    <View className="flex-row items-center gap-3 overflow-hidden rounded-xl border border-border bg-card px-4 py-3.5">
      <Checkbox
        checked={done}
        onCheckedChange={toggle}
        accessibilityLabel={done ? `Reopen ${item.body}` : `Mark ${item.body} done`}
      />
      <Pressable className="flex-1" onPress={() => toggle(!done)}>
        <Text className={cn(done && 'text-muted-foreground line-through')}>{item.body}</Text>
      </Pressable>
      {done ? (
        <Button variant="ghost" size="sm" className="h-7 px-2" onPress={() => toggle(false)}>
          <Text>Undo</Text>
        </Button>
      ) : null}
      {/* Mounted only while done: Undo unmounts it, checking again starts a fresh one. */}
      {done ? <CountdownBar durationMs={COMPLETED_VISIBLE_MS} /> : null}
    </View>
  );
}

/**
 * A thin bar along the bottom edge that shrinks from full width to nothing over
 * `durationMs`, matching how long a completed item stays before it's removed.
 * Animated with Reanimated so it runs on the UI thread.
 */
function CountdownBar({ durationMs }: { durationMs: number }) {
  const progress = useSharedValue(1);

  React.useEffect(() => {
    progress.value = withTiming(0, { duration: durationMs, easing: Easing.linear });
    return () => cancelAnimation(progress);
  }, [durationMs, progress]);

  // Scale from the left edge, so the bar shrinks right to left.
  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scaleX: progress.value }],
  }));

  return (
    <Animated.View
      pointerEvents="none"
      style={[
        { position: 'absolute', left: 0, right: 0, bottom: 0, height: 2, transformOrigin: 'left' },
        animatedStyle,
      ]}>
      <View className="h-full w-full bg-primary" />
    </Animated.View>
  );
}
