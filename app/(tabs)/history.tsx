import { Text } from '@/components/ui/text';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

/** PLACEHOLDER (step 4): the full session history is built in step 5. */
export default function HistoryScreen() {
  const insets = useSafeAreaInsets();

  return (
    <View className="flex-1 gap-2 bg-background px-4" style={{ paddingTop: insets.top + 16 }}>
      <Text variant="h3">History</Text>
      <Text className="text-muted-foreground">All your sessions will appear here.</Text>
    </View>
  );
}
