import { TypeDot } from '@/components/type-dot';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import type { SessionSummary } from '@/hooks/use-sessions';
import { formatDateOnly, todayDateOnly } from '@/lib/dates';
import { formatDuration, sessionTypeLabel } from '@/lib/sessions';
import { router } from 'expo-router';
import { ChevronRightIcon } from 'lucide-react-native';
import { Pressable, View } from 'react-native';

/** Compact summary of one session; tapping opens its detail screen. */
export function SessionRow({ session }: { session: SessionSummary }) {
  const date =
    session.trained_on === todayDateOnly() ? 'Today' : formatDateOnly(session.trained_on);

  return (
    <Pressable
      onPress={() => router.push({ pathname: '/session/[id]', params: { id: session.id } })}
      accessibilityRole="button"
      className="flex-row items-center gap-3 rounded-xl border border-border bg-card px-4 py-3.5 active:bg-accent">
      <TypeDot type={session.type} />
      <View className="flex-1 gap-0.5">
        <Text className="font-semibold">{sessionTypeLabel(session.type)}</Text>
        <Text className="text-sm text-muted-foreground">
          {date} · {formatDuration(session.duration_minutes)}
        </Text>
      </View>
      {session.focusItemCount > 0 ? (
        <Text className="text-sm text-muted-foreground">
          {session.focusItemCount} focus {session.focusItemCount === 1 ? 'item' : 'items'}
        </Text>
      ) : null}
      <Icon as={ChevronRightIcon} className="size-4 text-muted-foreground" />
    </Pressable>
  );
}
