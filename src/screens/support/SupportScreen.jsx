// Help & support: the user's tickets in tabs Open / Resolved / All (§3.6).
import React, {useCallback, useState} from 'react';
import {View, Text, FlatList, TouchableOpacity, RefreshControl, StyleSheet} from 'react-native';
import {useFocusEffect} from '@react-navigation/native';

import {useGetTicketsQuery} from '../../api/thumpsApi';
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
import {formatDate} from '../../utils/format';
import {colors} from '../../theme/colors';
import {spacing} from '../../theme/spacing';
import {fontSize} from '../../theme/typography';
import {TICKET_TABS, ticketStatusInfo} from './supportLogic';

const TicketItem = ({ticket, onPress}) => {
  const status = ticketStatusInfo(ticket.status);
  return (
    <TouchableOpacity
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${ticket.number}, ${ticket.subject}, ${status.label}`}>
      <Card highlighted={ticket.status === 'waiting'}>
        <View style={styles.header}>
          <Text style={uiStyles.muted}>{ticket.number}</Text>
          <Pill label={status.label} tone={status.tone} />
        </View>
        <Text style={styles.subject} numberOfLines={2}>
          {ticket.subject}
        </Text>
        <Text style={uiStyles.muted}>
          {ticket.topic_label}
          {ticket.link?.label ? ` · ${ticket.link.label}` : ''}
          {` · updated ${formatDate(ticket.updated_on)}`}
        </Text>
      </Card>
    </TouchableOpacity>
  );
};

export default function SupportScreen({navigation}) {
  const [tab, setTab] = useState('open');
  const {data, error, isLoading, isFetching, refetch} = useGetTicketsQuery(tab);

  useFocusEffect(
    useCallback(() => {
      refetch();
    }, [refetch]),
  );

  const counts = data?.counts || {};
  const tickets = data?.tickets || [];
  const newTicket = () => navigation.navigate(ACCOUNT_SCREENS.SUPPORT_NEW);

  return (
    <View style={uiStyles.screen}>
      <View style={styles.tabs} accessibilityRole="tablist">
        {TICKET_TABS.map(t => (
          <TouchableOpacity
            key={t.key}
            onPress={() => setTab(t.key)}
            accessibilityRole="tab"
            accessibilityState={{selected: tab === t.key}}
            style={[styles.tab, tab === t.key && styles.tabActive]}>
            <Text style={[styles.tabText, tab === t.key && styles.tabTextActive]}>
              {t.label}
              {counts[t.key] != null ? ` (${counts[t.key]})` : ''}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {isLoading ? (
        <LoadingState />
      ) : error && !tickets.length ? (
        <ErrorState message={error.message} onRetry={refetch} />
      ) : (
        <FlatList
          data={tickets}
          keyExtractor={t => String(t.id)}
          contentContainerStyle={[uiStyles.content, !tickets.length && styles.grow]}
          renderItem={({item}) => (
            <TicketItem
              ticket={item}
              onPress={() =>
                navigation.navigate(ACCOUNT_SCREENS.SUPPORT_TICKET, {ticketId: item.id})
              }
            />
          )}
          ListEmptyComponent={
            <EmptyState
              title={tab === 'open' ? 'No open tickets' : 'No tickets here'}
              text="Something not working? Raise a ticket and our team will reply."
            />
          }
          refreshControl={
            <RefreshControl refreshing={isFetching && !isLoading} onRefresh={refetch} tintColor={colors.gold} />
          }
        />
      )}

      <View style={styles.footer}>
        <Button title="Raise a ticket" onPress={newTicket} />
      </View>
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
  header: {flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center'},
  subject: {
    fontSize: fontSize.paragraph_1,
    fontWeight: '700',
    color: colors.text_color_1,
    marginVertical: spacing.xs,
  },
  grow: {flexGrow: 1},
  footer: {padding: spacing.md, borderTopWidth: 1, borderColor: colors.border},
});
