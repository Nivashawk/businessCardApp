// Opened by thumps://payment/result?order=&order_id=&status= (§2.9).
// The `status` in the link is not trusted: the order and the plan are re-read.
import React, {useEffect} from 'react';
import {View, Text, ScrollView, StyleSheet} from 'react-native';
import {useDispatch} from 'react-redux';

import {
  thumpsApi,
  useGetOrderQuery,
  useGetMySubscriptionQuery,
} from '../../api/thumpsApi';
import {
  Card,
  Row,
  Button,
  LoadingState,
  uiStyles,
} from '../../components/account/ui';
import {ACCOUNT_SCREENS} from '../../navigation/navigationRef';
import {formatMoney, formatDate} from '../../utils/format';
import {colors} from '../../theme/colors';
import {spacing} from '../../theme/spacing';
import {fontSize} from '../../theme/typography';
import {resolveOutcome} from './planLogic';

const OUTCOMES = {
  paid: {
    icon: '✓',
    color: colors.status_green,
    title: 'Payment received',
    text: 'Thank you! Your purchase is confirmed.',
  },
  pending: {
    icon: '…',
    color: colors.gold,
    title: 'Payment still processing',
    text: 'Some payments (for example UPI) take a few minutes. Check again shortly.',
  },
  failed: {
    icon: '!',
    color: colors.status_red,
    title: 'Payment failed',
    text: 'No money was taken for this order. You can try again.',
  },
  cancelled: {
    icon: '✕',
    color: colors.textSecondary,
    title: 'Payment cancelled',
    text: 'You left the checkout. Nothing was charged.',
  },
};

export default function PaymentResultScreen({route, navigation}) {
  const dispatch = useDispatch();
  const orderId = route.params?.order_id || null;
  const linkStatus = route.params?.status || null;

  const orderQuery = useGetOrderQuery(orderId, {
    skip: !orderId,
    refetchOnMountOrArgChange: true,
  });
  const subQuery = useGetMySubscriptionQuery();

  // A purchase changes the plan and the order and invoice lists: refetch them.
  useEffect(() => {
    dispatch(
      thumpsApi.util.invalidateTags([
        'Subscription',
        'Invoices',
        {type: 'Orders', id: 'LIST'},
      ]),
    );
  }, [dispatch, orderId, linkStatus]);

  const order = orderQuery.data;
  const outcomeKey = resolveOutcome(linkStatus, order);
  const outcome = OUTCOMES[outcomeKey];
  const checking = orderQuery.isFetching || subQuery.isFetching;

  if (orderId && orderQuery.isLoading) {
    return (
      <View style={uiStyles.screen}>
        <LoadingState text="Confirming your payment…" />
      </View>
    );
  }

  const sub = subQuery.data;

  return (
    <ScrollView style={uiStyles.screen} contentContainerStyle={uiStyles.content}>
      <View style={styles.hero}>
        <View style={[styles.icon, {borderColor: outcome.color}]}>
          <Text style={[styles.iconText, {color: outcome.color}]}>{outcome.icon}</Text>
        </View>
        <Text style={[uiStyles.title, styles.center]} accessibilityRole="header">
          {outcome.title}
        </Text>
        <Text style={[uiStyles.muted, styles.center]}>{outcome.text}</Text>
      </View>

      {order && (
        <Card>
          <Row label="Order" value={order.name} />
          <Row label="Date" value={formatDate(order.date)} />
          {(order.lines || []).map((line, i) => (
            <Row
              key={`${line.code}-${i}`}
              label={line.name}
              value={formatMoney(line.price_total, order.currency)}
            />
          ))}
          <Row strong label="Total" value={formatMoney(order.amount_total, order.currency)} />
        </Card>
      )}

      {orderQuery.error && (
        <Text style={[uiStyles.muted, styles.center]}>
          {orderQuery.error.message}
        </Text>
      )}

      {sub && outcomeKey === 'paid' && (
        <Card>
          <Row label="Your plan" value={sub.plan?.name || 'Free'} />
          {sub.end_date && <Row label="Valid until" value={formatDate(sub.end_date)} />}
        </Card>
      )}

      {outcomeKey === 'pending' && (
        <Button
          title="Check again"
          loading={checking}
          onPress={() => {
            orderQuery.refetch?.();
            subQuery.refetch();
          }}
        />
      )}
      {(outcomeKey === 'failed' || outcomeKey === 'cancelled') && (
        <Button
          title="Back to plans"
          onPress={() => navigation.navigate(ACCOUNT_SCREENS.PLANS)}
        />
      )}
      {outcomeKey === 'paid' && (
        <Button
          title="View my plan"
          onPress={() => navigation.navigate(ACCOUNT_SCREENS.PLANS)}
        />
      )}
      {!!order && (
        <Button
          title="View order"
          variant="secondary"
          onPress={() =>
            navigation.navigate(ACCOUNT_SCREENS.ORDER_DETAIL, {orderId: order.id})
          }
        />
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  hero: {alignItems: 'center', marginVertical: spacing.lg, gap: spacing.sm},
  icon: {
    width: 72,
    height: 72,
    borderRadius: 36,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconText: {fontSize: fontSize.heading_2 * 1.4, fontWeight: '700'},
  center: {textAlign: 'center'},
});
