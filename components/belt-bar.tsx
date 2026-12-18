import type { BeltColor } from '@/lib/profile-schema';
import { beltLabel } from '@/lib/profile-schema';
import { cn } from '@/lib/utils';
import { View } from 'react-native';

const BELT_COLORS: Record<BeltColor, string> = {
  white: '#F1F1EE',
  blue: '#2F6BEA',
  purple: '#7B3FE4',
  brown: '#7A4A26',
  black: '#161616',
};

// The rank bar near the belt's end holds the stripes: black on every belt except
// black belt, where it's traditionally red.
const RANK_BAR = { default: '#0A0A0A', black: '#C62828' };

/** The user's belt drawn as a belt: its color, the rank bar and white stripes. */
export function BeltBar({
  belt,
  stripes,
  className,
}: {
  belt: BeltColor;
  stripes: number;
  className?: string;
}) {
  const stripeLabel = `${stripes} ${stripes === 1 ? 'stripe' : 'stripes'}`;

  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={`${beltLabel(belt)} belt, ${stripeLabel}`}
      // A hairline edge keeps the white belt visible on light backgrounds and the
      // black belt visible on dark ones.
      className={cn(
        'h-3.5 flex-row justify-end overflow-hidden rounded-[3px] border border-black/10 dark:border-white/10',
        className
      )}
      style={{ backgroundColor: BELT_COLORS[belt] }}>
      <View
        className="mr-4 w-16 flex-row justify-end gap-[5px] pr-2.5"
        style={{ backgroundColor: belt === 'black' ? RANK_BAR.black : RANK_BAR.default }}>
        {Array.from({ length: stripes }, (_, i) => (
          <View key={i} className="w-1 bg-white" />
        ))}
      </View>
    </View>
  );
}
