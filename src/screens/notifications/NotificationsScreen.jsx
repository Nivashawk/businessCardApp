// In-app notifications (§2.13): newest first, unread marked, tap to open,
// "Mark all read", and the push on/off switch for this device.
import React, {useCallback, useEffect, useState} from 'react';
import {
  View,
  Text,
  FlatList,
  Switch,
  TouchableOpacity,
  RefreshControl,
  ActivityIndicator,
  Linking,
  StyleSheet,
} from 'react-native';
import {useFocusEffect} from '@react-navigation/native';

import {
  useGetNotificationsQuery,
  useMarkNotificationsReadMutation,
} from '../../api/thumpsApi';
import {Card, LoadingState, ErrorState, EmptyState, uiStyles} from '../../components/account/ui';
import {
  isPushAvailable,
  isPushEnabledByUser,
  setPushEnabledByUser,
} from '../../services/push';
import {syncPushToken} from '../../services/pushRegistration';
import {notificationRoute} from '../../navigation/notificationRoutes';
import {formatDate} from '../../utils/format';
import {colors} from '../../theme/colors';
import {spacing} from '../../theme/spacing';
import {fontSize} from '../../theme/typography';

const PushSwitch = () => {
  const [enabled, setEnabled] = useState(true);
  const [denied, setDenied] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    isPushEnabledByUser().then(setEnabled);
  }, []);

  const toggle = async value => {
    setBusy(true);
    setEnabled(value);
    await setPushEnabledByUser(value);
    const result = await syncPushToken();
    setDenied(value && result.reason === 'denied');
    setBusy(false);
  };

  return (
    <Card>
      <View style={styles.switchRow}>
        <View style={styles.flex}>
          <Text style={uiStyles.text}>Push notifications on this phone</Text>
          <Text style={uiStyles.muted}>You'll still see everything in this list.</Text>
        </View>
        <Switch
          value={enabled}
          onValueChange={toggle}
          disabled={busy}
          trackColor={{true: colors.goldDark}}
          thumbColor={enabled ? colors.gold : undefined}
          accessibilityLabel="Push notifications"
        />
      </View>
      {denied && (
        <TouchableOpacity onPress={() => Linking.openSettings()}>
          <Text style={styles.link}>
            Notifications are blocked for Thumps. Allow them in Settings ›
          </Text>
        </TouchableOpacity>
      )}
    </Card>
  );
};

const NotificationItem = ({item, onPress}) => (
  <TouchableOpacity
    onPress={onPress}
    accessibilityRole="button"
    accessibilityLabel={`${item.read ? '' : 'Unread. '}${item.title}. ${item.body}`}>
    <Card style={[styles.item, !item.read && styles.unread]}>
      {!item.read && <View style={styles.dot} />}
      <View style={styles.flex}>
        <Text style={[styles.title, !item.read && styles.titleUnread]}>{item.title}</Text>
        {!!item.body && <Text style={uiStyles.muted}>{item.body}</Text>}
        <Text style={[uiStyles.muted, styles.date]}>{formatDate(item.created_at)}</Text>
      </View>
    </Card>
  </TouchableOpacity>
);

export default function NotificationsScreen({navigation}) {
  const [page, setPage] = useState(0);
  const {data, error, isLoading, isFetching, refetch} = useGetNotificationsQuery(page);
  const [markRead] = useMarkNotificationsReadMutation();

  const items = data?.items || [];
  const unread = data?.unreadCount ?? 0;
  const hasMore = items.length < (data?.count ?? 0);

  const refresh = useCallback(() => (page === 0 ? refetch() : setPage(0)), [page, refetch]);

  useFocusEffect(
    useCallback(() => {
      refresh();
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []),
  );

  const open = item => {
    if (!item.read) {
      markRead({ids: [item.id]});
    }
    const route = notificationRoute({
      screen: item.screen,
      recordId: item.record_id,
      kind: item.kind,
    });
    if (route) {
      navigation.navigate(route.name, route.params);
    }
  };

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
      contentContainerStyle={uiStyles.content}
      data={items}
      keyExtractor={item => String(item.id)}
      ListHeaderComponent={
        <>
          {isPushAvailable() && <PushSwitch />}
          <View style={styles.headerRow}>
            <Text style={uiStyles.muted}>
              {unread ? `${unread} unread` : 'All caught up'}
            </Text>
            {unread > 0 && (
              <TouchableOpacity onPress={() => markRead({all: true})} accessibilityRole="button">
                <Text style={styles.link}>Mark all read</Text>
              </TouchableOpacity>
            )}
          </View>
        </>
      }
      renderItem={({item}) => <NotificationItem item={item} onPress={() => open(item)} />}
      onEndReached={() => hasMore && !isFetching && setPage(p => p + 1)}
      onEndReachedThreshold={0.4}
      ListFooterComponent={
        isFetching && hasMore ? <ActivityIndicator color={colors.gold} /> : null
      }
      ListEmptyComponent={
        <EmptyState
          title="No notifications yet"
          text="Points, plans, cards, events and support updates show up here."
        />
      }
      refreshControl={
        <RefreshControl
          refreshing={isFetching && page === 0 && !isLoading}
          onRefresh={refresh}
          tintColor={colors.gold}
        />
      }
    />
  );
}

const styles = StyleSheet.create({
  flex: {flex: 1},
  switchRow: {flexDirection: 'row', alignItems: 'center', gap: spacing.sm},
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  link: {color: colors.gold, fontWeight: '700', fontSize: fontSize.paragraph_2, paddingVertical: spacing.xs},
  item: {flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm},
  unread: {borderColor: colors.goldDark},
  dot: {width: 8, height: 8, borderRadius: 4, backgroundColor: colors.gold, marginTop: 6},
  title: {fontSize: fontSize.paragraph_2, color: colors.text_color_1},
  titleUnread: {fontWeight: '700'},
  date: {marginTop: spacing.xs},
});
