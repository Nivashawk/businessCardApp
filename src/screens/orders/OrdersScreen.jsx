// "Orders & invoices": two tabs, each a paginated list (20 per page).
import React, {useCallback, useState} from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  RefreshControl,
  ActivityIndicator,
  StyleSheet,
} from 'react-native';
import {useFocusEffect} from '@react-navigation/native';

import {useGetOrdersQuery, useGetInvoicesQuery} from '../../api/thumpsApi';
import {
  Card,
  Pill,
  Button,
  LoadingState,
  ErrorState,
  EmptyState,
  uiStyles,
} from '../../components/account/ui';
import {ACCOUNT_SCREENS} from '../../navigation/navigationRef';
import {formatMoney, formatDate} from '../../utils/format';
import {colors} from '../../theme/colors';
import {spacing} from '../../theme/spacing';
import {fontSize} from '../../theme/typography';
import {paymentStatusInfo, invoiceStateInfo, orderSummary} from './orderLabels';
import useInvoiceDownload from './useInvoiceDownload';

const TABS = [
  {key: 'orders', label: 'Orders'},
  {key: 'invoices', label: 'Invoices'},
];

// Shared paging: page 0 replaces the list, later pages are appended.
const usePagedList = useQuery => {
  const [page, setPage] = useState(0);
  const query = useQuery(page);
  const items = query.data?.items || [];
  const count = query.data?.count ?? 0;
  const hasMore = items.length < count;

  const refresh = () => {
    if (page === 0) {
      query.refetch();
    } else {
      setPage(0);
    }
  };
  const loadMore = () => {
    if (hasMore && !query.isFetching && !query.error) {
      setPage(p => p + 1);
    }
  };
  return {query, items, refresh, loadMore, page};
};

const OrderItem = ({order, onPress}) => {
  const status = paymentStatusInfo(order.payment_status);
  return (
    <TouchableOpacity
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`Order ${order.name}, ${status.label}, ${formatMoney(order.amount_total, order.currency)}`}>
      <Card>
        <View style={styles.itemHeader}>
          <Text style={styles.itemTitle}>{order.name}</Text>
          <Pill label={status.label} tone={status.tone} />
        </View>
        <Text style={uiStyles.muted}>{orderSummary(order)}</Text>
        <View style={styles.itemFooter}>
          <Text style={uiStyles.muted}>{formatDate(order.date)}</Text>
          <Text style={styles.amount}>{formatMoney(order.amount_total, order.currency)}</Text>
        </View>
      </Card>
    </TouchableOpacity>
  );
};

export const InvoiceItem = ({invoice, onDownload, downloading}) => {
  const state = invoiceStateInfo(invoice);
  return (
    <Card>
      <View style={styles.itemHeader}>
        <Text style={styles.itemTitle}>{invoice.number}</Text>
        <Pill label={state.label} tone={state.tone} />
      </View>
      <View style={styles.itemFooter}>
        <Text style={uiStyles.muted}>{formatDate(invoice.date)}</Text>
        <Text style={styles.amount}>
          {formatMoney(invoice.amount_total, invoice.currency)}
        </Text>
      </View>
      {invoice.amount_due > 0 && (
        <Text style={uiStyles.muted}>
          Due: {formatMoney(invoice.amount_due, invoice.currency)}
        </Text>
      )}
      <Button
        title="Download PDF"
        variant="secondary"
        loading={downloading}
        onPress={() => onDownload(invoice)}
      />
    </Card>
  );
};

const ListFooter = ({query, hasMore}) =>
  query.isFetching && hasMore ? (
    <ActivityIndicator color={colors.gold} style={styles.footer} />
  ) : null;

export default function OrdersScreen({navigation, route}) {
  const [tab, setTab] = useState(route.params?.tab === 'invoices' ? 'invoices' : 'orders');
  const orders = usePagedList(useGetOrdersQuery);
  const invoices = usePagedList(useGetInvoicesQuery);
  const {download, downloadingId} = useInvoiceDownload();

  const active = tab === 'orders' ? orders : invoices;

  useFocusEffect(
    useCallback(() => {
      active.refresh();
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [tab]),
  );

  const renderBody = () => {
    if (active.query.isLoading) {
      return <LoadingState />;
    }
    if (active.query.error && !active.items.length) {
      return <ErrorState message={active.query.error.message} onRetry={active.refresh} />;
    }
    return (
      <FlatList
        data={active.items}
        keyExtractor={item => String(item.id)}
        contentContainerStyle={[uiStyles.content, !active.items.length && styles.grow]}
        renderItem={({item}) =>
          tab === 'orders' ? (
            <OrderItem
              order={item}
              onPress={() =>
                navigation.navigate(ACCOUNT_SCREENS.ORDER_DETAIL, {orderId: item.id})
              }
            />
          ) : (
            <InvoiceItem
              invoice={item}
              onDownload={download}
              downloading={downloadingId === item.id}
            />
          )
        }
        onEndReached={active.loadMore}
        onEndReachedThreshold={0.4}
        ListFooterComponent={
          <ListFooter query={active.query} hasMore={active.items.length < (active.query.data?.count ?? 0)} />
        }
        ListEmptyComponent={
          tab === 'orders' ? (
            <EmptyState
              title="No orders yet"
              text="Plans and NFC cards you buy on the website show up here."
            />
          ) : (
            <EmptyState title="No invoices yet" text="Invoices appear once an order is paid." />
          )
        }
        refreshControl={
          <RefreshControl
            refreshing={active.query.isFetching && active.page === 0 && !active.query.isLoading}
            onRefresh={active.refresh}
            tintColor={colors.gold}
          />
        }
      />
    );
  };

  return (
    <View style={uiStyles.screen}>
      <View style={styles.tabs} accessibilityRole="tablist">
        {TABS.map(t => (
          <TouchableOpacity
            key={t.key}
            accessibilityRole="tab"
            accessibilityState={{selected: tab === t.key}}
            onPress={() => setTab(t.key)}
            style={[styles.tab, tab === t.key && styles.tabActive]}>
            <Text style={[styles.tabText, tab === t.key && styles.tabTextActive]}>
              {t.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
      {renderBody()}
    </View>
  );
}

const styles = StyleSheet.create({
  tabs: {
    flexDirection: 'row',
    marginHorizontal: spacing.md,
    marginTop: spacing.md,
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: 4,
  },
  tab: {flex: 1, paddingVertical: spacing.sm, borderRadius: 10, alignItems: 'center'},
  tabActive: {backgroundColor: colors.gold},
  tabText: {fontSize: fontSize.paragraph_2, color: colors.textSecondary, fontWeight: '600'},
  tabTextActive: {color: colors.background},
  itemHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.xs,
  },
  itemTitle: {fontSize: fontSize.paragraph_1, fontWeight: '700', color: colors.text_color_1},
  itemFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: spacing.sm,
  },
  amount: {fontSize: fontSize.paragraph_1, fontWeight: '700', color: colors.gold},
  footer: {marginVertical: spacing.md},
  grow: {flexGrow: 1},
});
