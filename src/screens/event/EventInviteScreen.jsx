// Invite Thumps users to an event (§2.5 invite): people met at this event
// and people who shared a card with the user. Each gets an event_invite
// notification; people already invited or joined are left out.
import React, {useMemo, useState} from 'react';
import {View, Text, FlatList, TouchableOpacity, TextInput, StyleSheet} from 'react-native';
import {useSelector} from 'react-redux';
import Toast from 'react-native-toast-message';

import {
  useGetEventAttendeesQuery,
  useGetEventPeopleQuery,
  useGetReceivedSharesQuery,
  useInviteToEventMutation,
} from '../../api/thumpsApi';
import {Button, LoadingState, EmptyState, uiStyles} from '../../components/account/ui';
import {colors} from '../../theme/colors';
import {spacing} from '../../theme/spacing';
import {fontSize} from '../../theme/typography';
import {inviteCandidates} from './eventLogic';

export default function EventInviteScreen({route, navigation}) {
  const eventId = route.params?.eventId;
  const selfId = useSelector(state => state.session?.partnerId);
  const attendees = useGetEventAttendeesQuery(eventId);
  const people = useGetEventPeopleQuery(eventId);
  const received = useGetReceivedSharesQuery();
  const [invite, {isLoading: sending}] = useInviteToEventMutation();
  const [selected, setSelected] = useState([]);
  const [search, setSearch] = useState('');

  const candidates = useMemo(
    () =>
      inviteCandidates({
        people: people.data,
        received: received.data,
        attendees: attendees.data?.attendees,
        selfId,
      }),
    [people.data, received.data, attendees.data, selfId],
  );
  const shown = search.trim()
    ? candidates.filter(c => c.name.toLowerCase().includes(search.trim().toLowerCase()))
    : candidates;

  const toggle = id =>
    setSelected(s => (s.includes(id) ? s.filter(x => x !== id) : [...s, id]));

  const send = async () => {
    try {
      const {invited, message} = await invite({eventId, partnerIds: selected}).unwrap();
      Toast.show({
        type: 'success',
        text1: message || 'Invitations sent.',
        text2: invited != null ? `${invited} new invitation${invited === 1 ? '' : 's'}` : undefined,
      });
      navigation.goBack();
    } catch (e) {
      Toast.show({type: 'error', text1: 'Invite', text2: e?.message});
    }
  };

  if (attendees.isLoading || people.isLoading || received.isLoading) {
    return (
      <View style={uiStyles.screen}>
        <LoadingState />
      </View>
    );
  }

  return (
    <View style={uiStyles.screen}>
      <FlatList
        contentContainerStyle={[uiStyles.content, !shown.length && styles.grow]}
        data={shown}
        keyExtractor={c => String(c.partnerId)}
        ListHeaderComponent={
          <>
            <Text style={[uiStyles.muted, styles.gap]}>
              Choose people to invite. They get a notification and can join from it. You
              can also share the event link with anyone.
            </Text>
            {candidates.length > 6 && (
              <TextInput
                value={search}
                onChangeText={setSearch}
                placeholder="Search by name"
                placeholderTextColor={colors.textSecondary}
                style={styles.search}
                accessibilityLabel="Search people"
              />
            )}
          </>
        }
        renderItem={({item}) => {
          const on = selected.includes(item.partnerId);
          return (
            <TouchableOpacity
              style={[styles.row, on && styles.rowOn]}
              onPress={() => toggle(item.partnerId)}
              accessibilityRole="checkbox"
              accessibilityState={{checked: on}}>
              <Text style={[styles.mark, on && styles.markOn]}>{on ? '☑' : '☐'}</Text>
              <View style={styles.flex}>
                <Text style={uiStyles.text}>{item.name}</Text>
                <Text style={uiStyles.muted}>
                  {item.source === 'met' ? 'Met at this event' : 'Shared a card with you'}
                </Text>
              </View>
            </TouchableOpacity>
          );
        }}
        ListEmptyComponent={
          <EmptyState
            title="Nobody to invite yet"
            text="People who share a business card with you appear here. Use “Share event” to invite anyone else."
          />
        }
      />
      {candidates.length > 0 && (
        <View style={styles.footer}>
          <Button
            title={selected.length ? `Invite ${selected.length}` : 'Choose people'}
            onPress={send}
            loading={sending}
            disabled={!selected.length}
          />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  grow: {flexGrow: 1},
  gap: {marginBottom: spacing.md},
  flex: {flex: 1},
  search: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    color: colors.text_color_1,
    backgroundColor: colors.surface,
    fontSize: fontSize.paragraph_2,
    marginBottom: spacing.md,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    minHeight: 56,
    paddingHorizontal: spacing.sm,
    borderRadius: 10,
    marginBottom: spacing.xs,
  },
  rowOn: {backgroundColor: colors.surface},
  mark: {fontSize: fontSize.paragraph_1, color: colors.textSecondary, width: 24},
  markOn: {color: colors.gold},
  footer: {
    padding: spacing.md,
    borderTopWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.background,
  },
});
