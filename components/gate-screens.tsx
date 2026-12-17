import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { ActivityIndicator, View } from 'react-native';

/** Shown while the root layout waits to learn whether the user has a profile. */
export function FullScreenSpinner() {
  return (
    <View className="flex-1 items-center justify-center bg-background">
      <ActivityIndicator size="large" />
    </View>
  );
}

/**
 * Shown when the profile check fails (e.g. no signal). We don't know whether the
 * user has a profile, so we must not send them to onboarding: retry instead.
 */
export function ProfileLoadError({
  message,
  onRetry,
  isRetrying,
}: {
  message: string;
  onRetry: () => void;
  isRetrying: boolean;
}) {
  return (
    <View className="flex-1 items-center justify-center gap-4 bg-background p-6">
      <Text variant="h3" className="text-center">
        Couldn't load your profile
      </Text>
      <Text className="text-center text-muted-foreground">
        Check your connection and try again.
      </Text>
      <Text className="text-center font-mono text-xs text-muted-foreground">{message}</Text>
      <Button
        onPress={onRetry}
        disabled={isRetrying}
        className={isRetrying ? 'opacity-50' : undefined}>
        <Text>{isRetrying ? 'Trying…' : 'Try again'}</Text>
      </Button>
    </View>
  );
}
