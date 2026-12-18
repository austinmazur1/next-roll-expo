import { SessionRow } from '@/components/session-row';
import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { useSessionHistory } from '@/hooks/use-sessions';
import * as React from 'react';
import { ActivityIndicator, FlatList, RefreshControl, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

/** Every session, newest first, loaded 20 at a time as you scroll. */
export default function HistoryScreen() {
  const insets = useSafeAreaInsets();
  const history = useSessionHistory();
  const [refreshing, setRefreshing] = React.useState(false);

  const sessions = React.useMemo(() => history.data?.pages.flat() ?? [], [history.data]);

  async function onRefresh() {
    setRefreshing(true);
    await history.refetch();
    setRefreshing(false);
  }

  function onEndReached() {
    // Only one page request at a time, and only if another page exists.
    if (history.hasNextPage && !history.isFetchingNextPage) {
      history.fetchNextPage();
    }
  }

  return (
    <FlatList
      className="flex-1 bg-background"
      contentContainerClassName="gap-3 px-4 pb-8"
      contentContainerStyle={{ paddingTop: insets.top + 16 }}
      data={sessions}
      keyExtractor={(session) => session.id}
      renderItem={({ item }) => <SessionRow session={item} />}
      // Start loading the next page when within half a screen of the bottom.
      onEndReached={onEndReached}
      onEndReachedThreshold={0.5}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      ListHeaderComponent={<Text variant="h3">History</Text>}
      ListEmptyComponent={
        history.isPending ? (
          <ActivityIndicator />
        ) : history.isError ? (
          <View className="gap-2">
            <Text className="text-muted-foreground">Couldn't load your sessions.</Text>
            <Button variant="outline" className="self-start" onPress={() => history.refetch()}>
              <Text>Retry</Text>
            </Button>
          </View>
        ) : (
          <Text className="text-muted-foreground">No sessions yet. Log one from Home.</Text>
        )
      }
      ListFooterComponent={
        history.isFetchingNextPage ? (
          <ActivityIndicator className="py-4" />
        ) : history.isFetchNextPageError ? (
          <Button variant="outline" className="self-center" onPress={() => history.fetchNextPage()}>
            <Text>Couldn't load more. Retry</Text>
          </Button>
        ) : undefined
      }
    />
  );
}
