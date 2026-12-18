import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Text } from '@/components/ui/text';
import type { FollowUp } from '@/hooks/use-follow-ups';
import { cn } from '@/lib/utils';
import { Pressable, View } from 'react-native';

/**
 * One focus item with a checkbox. Completed items are crossed out and offer Undo
 * (the caller decides how long they stay visible).
 */
export function FocusItemRow({
  item,
  onToggle,
}: {
  item: FollowUp;
  onToggle: (completed: boolean) => void;
}) {
  const done = !!item.completed_at;

  return (
    <View className="flex-row items-center gap-3 rounded-md border border-border px-3 py-3">
      <Checkbox
        checked={done}
        onCheckedChange={(checked) => onToggle(checked)}
        accessibilityLabel={done ? `Reopen ${item.body}` : `Mark ${item.body} done`}
      />
      <Pressable className="flex-1" onPress={() => onToggle(!done)}>
        <Text className={cn(done && 'text-muted-foreground line-through')}>{item.body}</Text>
      </Pressable>
      {done ? (
        <Button variant="ghost" size="sm" className="h-7 px-2" onPress={() => onToggle(false)}>
          <Text>Undo</Text>
        </Button>
      ) : null}
    </View>
  );
}
