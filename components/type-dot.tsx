import { SESSION_TYPE_COLORS, type SessionType } from '@/lib/sessions';
import { cn } from '@/lib/utils';
import { View } from 'react-native';

/** The small color dot for a session type. Decorative: always shown next to the label. */
export function TypeDot({ type, className }: { type: SessionType; className?: string }) {
  return (
    <View
      aria-hidden
      importantForAccessibility="no"
      className={cn('size-2.5 rounded-full', className)}
      style={{ backgroundColor: SESSION_TYPE_COLORS[type] }}
    />
  );
}
