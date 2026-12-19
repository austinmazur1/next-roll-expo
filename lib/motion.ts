import { FadeInUp, ReduceMotion } from 'react-native-reanimated';

/**
 * The app's one entrance: fade in while rising 8px, ~250ms, each block ~50ms after
 * the previous. Runs once when a view mounts (not on refetches). With the phone's
 * Reduce Motion setting on, Reanimated skips it (ReduceMotion.System).
 */
export function enterUp(order = 0) {
  return FadeInUp.duration(250)
    .delay(order * 50)
    .withInitialValues({ opacity: 0, transform: [{ translateY: 8 }] })
    .reduceMotion(ReduceMotion.System);
}
