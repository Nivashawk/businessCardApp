// One order (/api/orders/<id>): lines, totals, invoices, billing address.
import React from 'react';
import {View, Text, ScrollView, RefreshControl, StyleSheet} from 'react-native';

import {useGetOrderQuery} from '../../api/thumpsApi';
import {
  Card,
  Row,
  Pill,
  Button,
  SectionTitle,
  LoadingState,
  ErrorState,
  uiStyles,
} from '../../components/account/ui';
import {formatMoney, formatDate} from '../../utils/format';
import {ACCOUNT_SCREENS} from '../../navigation/navigationRef';
import {colors} from '../../theme/colors';
import {spacing} from '../../theme/spacing';
import {paymentStatusInfo} from './orderLabels';
import {InvoiceItem} from './OrdersScreen';
import useInvoiceDownload from './useInvoiceDownload';

const addressLines = a =>
  [
    a?.company_name && a.company_name !== a.name ? a.company_name : null,
    a?.street,
    [a?.city, a?.state, a?.zip].filter(Boolean).join(', '),
    a?.gstin ? `GSTIN ${a.gstin}` : null,
  ].filter(Boolean);

export default function OrderDetailScreen({route, navigation}) {
  const orderId = route.params?.orderId;
  const {data: order, error, isLoading, isFetching, refetch} = useGetOrderQuery(orderId, {
    skip: !orderId,
  });
  const {download, downloadingId} = useInvoiceDownload();

  if (isLoading) {
    return (
      <View style={uiStyles.screen}>
        <LoadingState />
      </View>
    );
  }
  if (error || !order) {
    return (
      <View style={uiStyles.screen}>
        <ErrorState message={error?.message || 'Order not found.'} onRetry={refetch} />
      </View>
    );
  }

  const status = paymentStatusInfo(order.payment_status);
  const address = addressLines(order.billing_address);

  return (
    <ScrollView
      style={uiStyles.screen}
      contentContainerStyle={uiStyles.content}
      refreshControl={
        <RefreshControl refreshing={isFetching} onRefresh={refetch} tintColor={colors.gold} />
      }>
      <Card highlighted>
        <View style={styles.header}>
          <Text style={uiStyles.title}>{order.name}</Text>
          <Pill label={status.label} tone={status.tone} />
        </View>
        <Text style={uiStyles.muted}>{formatDate(order.date)}</Text>
      </Card>

      <SectionTitle>Items</SectionTitle>
      <Card>
        {(order.lines || []).map((line, i) => (
          <Row
            key={`${line.code}-${i}`}
            label={line.quantity > 1 ? `${line.name} × ${line.quantity}` : line.name}
            value={formatMoney(line.price_subtotal, order.currency)}
          />
        ))}
        <View style={styles.divider} />
        <Row label="Subtotal" value={formatMoney(order.amount_untaxed, order.currency)} />
        <Row label="GST" value={formatMoney(order.amount_tax, order.currency)} />
        <Row strong label="Total" value={formatMoney(order.amount_total, order.currency)} />
      </Card>

      {!!order.invoices?.length && (
        <>
          <SectionTitle>Invoices</SectionTitle>
          {order.invoices.map(inv => (
            <InvoiceItem
              key={inv.id}
              invoice={inv}
              onDownload={download}
              downloading={downloadingId === inv.id}
            />
          ))}
        </>
      )}

      {!!order.billing_address && (
        <>
          <SectionTitle>Billing address</SectionTitle>
          <Card>
            <Text style={uiStyles.text}>{order.billing_address.name}</Text>
            {address.map(line => (
              <Text key={line} style={uiStyles.muted}>
                {line}
              </Text>
            ))}
          </Card>
        </>
      )}

      <Button
        title="Need help with this order?"
        variant="secondary"
        onPress={() =>
          navigation.navigate(ACCOUNT_SCREENS.SUPPORT_NEW, {
            topic: 'payments',
            subject: `Order ${order.name}`,
            link: {type: 'order', id: order.id},
          })
        }
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.xs,
  },
  divider: {height: 1, backgroundColor: colors.border, marginVertical: spacing.sm},
});
