// Points history (/api/points/history), newest first, 50 per page.
import React, {useState} from 'react';
import {View, Text, FlatList, RefreshControl, ActivityIndicator, StyleSheet} from 'react-native';

import {useGetPointsHistoryQuery} from '../../api/thumpsApi';
import {Card, LoadingState, ErrorState, EmptyState, uiStyles} from '../../components/account/ui';
import {formatDate} from '../../utils/format';
import {colors} from '../../theme/colors';
import {spacing} from '../../theme/spacing';
import {fontSize} from '../../theme/typography';
import {REASON_LABELS} from './pointsLogic';

const HistoryRow = ({row}) => {
  const earned = row.points > 0;
  return (
    <Card style={styles.row}>
      <View style={styles.flex}>
        <Text style={uiStyles.text}>{REASON_LABELS[row.reason] || row.reason}</Text>
        {!!row.description && <Text style={uiStyles.muted}>{row.description}</Text>}
        <Text style={uiStyles.muted}>
          {formatDate(row.date)}
          {earned && row.expires_on ? ` · expires ${formatDate(row.expires_on)}` : ''}
          {row.cash_points ? ' · cash points' : ''}
        </Text>
      </View>
      <Text style={[styles.points, {color: earned ? colors.status_green : colors.status_red}]}>
        {earned ? '+' : '−'}
        {Math.abs(row.points)}
      </Text>
    </Card>
  );
};

export default function PointsHistoryScreen() {
  const [page, setPage] = useState(0);
  const {data, error, isLoading, isFetching, refetch} = useGetPointsHistoryQuery(page);
  const items = data?.items || [];
  const hasMore = items.length < (data?.count ?? 0);

  const refresh = () => (page === 0 ? refetch() : setPage(0));

  if (isLoading) {
    return (
      <View style={uiStyles.screen}>
        <LoadingState />
      </View>
    );
  }
  if (error && !items.length) {
    return (
      <View style={uiStyles.screen}>
        <ErrorState message={error.message} onRetry={refresh} />
      </View>
    );
  }

  return (
    <FlatList
      style={uiStyles.screen}
      contentContainerStyle={[uiStyles.content, !items.length && styles.grow]}
      data={items}
      keyExtractor={(row, i) => `${row.date}-${row.reason}-${i}`}
      renderItem={({item}) => <HistoryRow row={item} />}
      onEndReached={() => hasMore && !isFetching && setPage(p => p + 1)}
      onEndReachedThreshold={0.4}
      ListFooterComponent={
        isFetching && hasMore ? <ActivityIndicator color={colors.gold} /> : null
      }
      ListEmptyComponent={
        <EmptyState title="No points yet" text="Invite friends to start earning points." />
      }
      refreshControl={
        <RefreshControl
          refreshing={isFetching && page === 0}
          onRefresh={refresh}
          tintColor={colors.gold}
        />
      }
    />
  );
}

const styles = StyleSheet.create({
  row: {flexDirection: 'row', alignItems: 'center', gap: spacing.sm},
  flex: {flex: 1, gap: 2},
  points: {fontSize: fontSize.paragraph_1, fontWeight: '700'},
  grow: {flexGrow: 1},
});
