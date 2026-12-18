import { SessionRow } from '@/components/session-row';
import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { useSessionHistory, type SessionSummary } from '@/hooks/use-sessions';
import { formatMonthHeading, monthOf } from '@/lib/dates';
import * as React from 'react';
import { ActivityIndicator, RefreshControl, SectionList, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

type MonthSection = { month: string; data: SessionSummary[] };

/**
 * Sessions are already newest first, so consecutive sessions in the same month
 * form one section. A month cut off by a page boundary simply grows when the
 * next page arrives (no totals, so nothing is ever wrong mid-load).
 */
function groupByMonth(sessions: SessionSummary[]): MonthSection[] {
  const sections: MonthSection[] = [];
  for (const session of sessions) {
    const month = monthOf(session.trained_on);
    const last = sections[sections.length - 1];
    if (last?.month === month) last.data.push(session);
    else sections.push({ month, data: [session] });
  }
  return sections;
}

/** Every session, newest first, grouped by month and loaded 20 at a time as you scroll. */
export default function HistoryScreen() {
  const insets = useSafeAreaInsets();
  const history = useSessionHistory();
  const [refreshing, setRefreshing] = React.useState(false);

  const sections = React.useMemo(
    () => groupByMonth(history.data?.pages.flat() ?? []),
    [history.data]
  );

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
    // The list starts below the status bar (padding on the wrapper, not the content),
    // so a sticky month heading never sits behind the clock.
    <View className="flex-1 bg-background" style={{ paddingTop: insets.top }}>
      <SectionList
        className="flex-1"
        contentContainerClassName="px-4 pb-8 pt-4"
        sections={sections}
        keyExtractor={(session) => session.id}
        renderItem={({ item }) => <SessionRow session={item} />}
        ItemSeparatorComponent={RowGap}
        renderSectionHeader={({ section }) => (
          // Opaque background: on iOS the heading sticks while its month scrolls under it.
          <View className="bg-background pb-2 pt-6">
            <Text className="text-xs uppercase tracking-widest text-muted-foreground font-semibold">
              {formatMonthHeading(section.month)}
            </Text>
          </View>
        )}
        stickySectionHeadersEnabled
        // Start loading the next page when within half a screen of the bottom.
        onEndReached={onEndReached}
        onEndReachedThreshold={0.5}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        ListHeaderComponent={<Text variant="h3">History</Text>}
        ListEmptyComponent={
          <View className="pt-4">
            {history.isPending ? (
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
            )}
          </View>
        }
        ListFooterComponent={
          history.isFetchingNextPage ? (
            <ActivityIndicator className="py-4" />
          ) : history.isFetchNextPageError ? (
            <Button
              variant="outline"
              className="mt-4 self-center"
              onPress={() => history.fetchNextPage()}>
              <Text>Couldn't load more. Retry</Text>
            </Button>
          ) : undefined
        }
      />
    </View>
  );
}

function RowGap() {
  return <View className="h-3" />;
}
