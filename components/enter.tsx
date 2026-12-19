import { enterUp } from '@/lib/motion';
import * as React from 'react';
import { View } from 'react-native';
import Animated from 'react-native-reanimated';

/**
 * Fades its children up once on mount (see lib/motion). NativeWind doesn't apply
 * className to Reanimated's Animated.View, so the Animated.View only animates and
 * a plain View inside it takes the classes.
 */
export function Enter({
  order = 0,
  className,
  children,
}: {
  order?: number;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <Animated.View entering={enterUp(order)}>
      <View className={className}>{children}</View>
    </Animated.View>
  );
}
