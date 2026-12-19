import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';

/**
 * The app's two haptic moments, kept deliberately few so they stay meaningful.
 * Best effort: a device without haptics (or web) just skips them.
 */
export const haptics = {
  /** A session was saved. */
  saved() {
    if (Platform.OS === 'web') return;
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
  },
  /** A focus item was ticked done (not on undo). */
  ticked() {
    if (Platform.OS === 'web') return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
  },
};
