// The user's withdrawal requests (/api/points/withdrawals), newest first.
import React from 'react';
import {View, Text, FlatList, RefreshControl, StyleSheet} from 'react-native';

import {useGetWithdrawalsQuery} from '../../api/thumpsApi';
import {
  Card,
  Row,
  Pill,
  LoadingState,
  ErrorState,
  EmptyState,
  uiStyles,
} from '../../components/account/ui';
import {formatMoney, formatDate} from '../../utils/format';
import {colors} from '../../theme/colors';
import {spacing} from '../../theme/spacing';
import {fontSize} from '../../theme/typography';
import {withdrawalStateInfo} from './pointsLogic';

export const WithdrawalCard = ({item}) => {
  const state = withdrawalStateInfo(item.state);
  return (
    <Card>
      <View style={styles.header}>
        <Text style={styles.title}>{item.name}</Text>
        <Pill label={state.label} tone={state.tone} />
      </View>
      <Row label="Requested" value={formatDate(item.date)} />
      <Row label="Points" value={String(item.points)} />
      <Row label="Amount" value={formatMoney(item.amount, item.currency)} />
      <Row label={item.method === 'upi' ? 'UPI ID' : 'Bank account'} value={item.account} />
      {item.state === 'paid' && (
        <>
          {!!item.paid_date && <Row label="Paid on" value={formatDate(item.paid_date)} />}
          {!!item.payout_reference && <Row label="Reference" value={item.payout_reference} />}
        </>
      )}
      {item.state === 'rejected' && !!item.reject_reason && (
        <Text style={[uiStyles.muted, styles.note]}>Reason: {item.reject_reason}</Text>
      )}
      {!!state.text && <Text style={[uiStyles.muted, styles.note]}>{state.text}</Text>}
    </Card>
  );
};

export default function WithdrawalsScreen() {
  const {data = [], error, isLoading, isFetching, refetch} = useGetWithdrawalsQuery(undefined, {
    refetchOnMountOrArgChange: true,
  });

  if (isLoading) {
    return (
      <View style={uiStyles.screen}>
        <LoadingState />
      </View>
    );
  }
  if (error && !data.length) {
    return (
      <View style={uiStyles.screen}>
        <ErrorState message={error.message} onRetry={refetch} />
      </View>
    );
  }

  return (
    <FlatList
      style={uiStyles.screen}
      contentContainerStyle={[uiStyles.content, !data.length && styles.grow]}
      data={data}
      keyExtractor={item => String(item.id)}
      renderItem={({item}) => <WithdrawalCard item={item} />}
      ListEmptyComponent={
        <EmptyState title="No withdrawals yet" text="Your withdrawal requests show up here." />
      }
      refreshControl={
        <RefreshControl refreshing={isFetching} onRefresh={refetch} tintColor={colors.gold} />
      }
    />
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.xs,
  },
  title: {fontSize: fontSize.paragraph_1, fontWeight: '700', color: colors.text_color_1},
  note: {marginTop: spacing.sm},
  grow: {flexGrow: 1},
});
