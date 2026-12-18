import { Text } from '@/components/ui/text';
import type { SessionSummary } from '@/hooks/use-sessions';
import { formatDateOnly, todayDateOnly } from '@/lib/dates';
import { formatDuration, sessionTypeLabel } from '@/lib/sessions';
import { View } from 'react-native';

/** Compact summary of one session: date, type, duration, focus item count. */
export function SessionRow({ session }: { session: SessionSummary }) {
  const date =
    session.trained_on === todayDateOnly() ? 'Today' : formatDateOnly(session.trained_on);

  return (
    <View className="flex-row items-center justify-between rounded-md border border-border px-3 py-3">
      <View className="gap-0.5">
        <Text className="font-medium">{sessionTypeLabel(session.type)}</Text>
        <Text className="text-sm text-muted-foreground">
          {date} · {formatDuration(session.duration_minutes)}
        </Text>
      </View>
      {session.focusItemCount > 0 ? (
        <Text className="text-sm text-muted-foreground">
          {session.focusItemCount} focus {session.focusItemCount === 1 ? 'item' : 'items'}
        </Text>
      ) : null}
    </View>
  );
}
