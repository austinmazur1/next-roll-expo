import { cn } from '@/lib/utils';
import { HeaderHeightContext } from 'expo-router/react-navigation';
import * as React from 'react';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

/**
 * What the screen's top edge sits under:
 * - 'status-bar': no navigation header (e.g. sign-in, onboarding), so clear the status bar.
 * - 'transparent-header': a see-through header (back button) floats over the content,
 *   so clear the whole header, which already includes the status bar.
 * - 'none': nothing overlaps the top (e.g. an iOS modal sheet).
 */
type TopInset = 'status-bar' | 'transparent-header' | 'none';

const EXTRA_SPACE = 32;

/**
 * Scrollable, centered form screen that keeps its content clear of the status bar,
 * notch, transparent headers and the home indicator. Uses the device's real inset
 * sizes from react-native-safe-area-context.
 */
export function ScreenScrollView({
  topInset = 'status-bar',
  className,
  children,
}: {
  topInset?: TopInset;
  /** Classes for the inner max-width content column. */
  className?: string;
  children: React.ReactNode;
}) {
  const insets = useSafeAreaInsets();
  // Undefined when the screen has no header; `useHeaderHeight()` would throw instead.
  const headerHeight = React.useContext(HeaderHeightContext) ?? 0;

  const top =
    topInset === 'transparent-header'
      ? Math.max(headerHeight, insets.top)
      : topInset === 'status-bar'
        ? insets.top
        : 0;

  return (
    <ScrollView
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="interactive"
      contentContainerClassName="sm:flex-1 items-center justify-center px-4 sm:px-6"
      contentContainerStyle={{
        paddingTop: top + EXTRA_SPACE,
        paddingBottom: insets.bottom + EXTRA_SPACE,
      }}>
      <View className={cn('w-full max-w-sm', className)}>{children}</View>
    </ScrollView>
  );
}
