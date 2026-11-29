// Event detail for the organiser and for attendees (§2.5, flow §3.9):
// details, state changes, share, files, attendees, people met, stats, leave.
import React, {useState} from 'react';
import {View, Text, ScrollView, TouchableOpacity, RefreshControl, Alert, StyleSheet} from 'react-native';
import {useDispatch} from 'react-redux';
import Toast from 'react-native-toast-message';

import {
  useGetEventQuery,
  useSetEventStateMutation,
  useGetEventAttendeesQuery,
  useGetEventPeopleQuery,
  useGetEventStatsQuery,
  useJoinEventMutation,
  useLeaveEventMutation,
  useAddEventFilesMutation,
  useRemoveEventFilesMutation,
} from '../../api/thumpsApi';
import {deleteEvent} from '../../redux/slices/events/deleteEvents';
import {
  Card,
  Row,
  Pill,
  Button,
  Banner,
  SectionTitle,
  LoadingState,
  ErrorState,
  uiStyles,
} from '../../components/account/ui';
import {openInBrowser} from '../../utils/openWebsite';
import {formatDate} from '../../utils/format';
import {
  pickImages,
  pickDocuments,
  isDocumentPickerAvailable,
  isPickerCancel,
} from '../../services/filePicker';
import {colors} from '../../theme/colors';
import {spacing} from '../../theme/spacing';
import {fontSize} from '../../theme/typography';
import EventShareSheet from './EventShareSheet';
import {
  eventStateInfo,
  eventTypeLabel,
  isOwner,
  ownerActions,
  formatFileSize,
  MAX_EVENT_FILE_BYTES,
} from './eventLogic';
import {EVENT_SCREENS} from './eventScreens';

const Files = ({event, canEdit}) => {
  const [addFiles, {isLoading: adding}] = useAddEventFilesMutation();
  const [removeFiles] = useRemoveEventFilesMutation();
  const files = event.files || [];

  const upload = async picker => {
    try {
      const picked = await picker();
      const tooBig = picked.filter(f => (f.size || 0) > MAX_EVENT_FILE_BYTES);
      const ok = picked.filter(f => (f.size || 0) <= MAX_EVENT_FILE_BYTES);
      if (tooBig.length) {
        Toast.show({
          type: 'error',
          text1: 'Files',
          text2: `${tooBig.map(f => f.filename).join(', ')}: larger than 10 MB.`,
        });
      }
      if (!ok.length) {
        return;
      }
      const {message} = await addFiles({
        eventId: event.id,
        files: ok.map(f => ({filename: f.filename, data: f.data})),
      }).unwrap();
      Toast.show({type: 'success', text1: 'Files', text2: message || 'Files added.'});
    } catch (e) {
      if (!isPickerCancel(e)) {
        // plan_feature (event_files) opens the upgrade sheet by itself
        if (e?.errorCode !== 'plan_feature') {
          Toast.show({type: 'error', text1: 'Files', text2: e?.message});
        }
      }
    }
  };

  const confirmRemove = file =>
    Alert.alert('Remove file?', file.name, [
      {text: 'Cancel', style: 'cancel'},
      {
        text: 'Remove',
        style: 'destructive',
        onPress: async () => {
          try {
            await removeFiles({eventId: event.id, fileIds: [file.id]}).unwrap();
          } catch (e) {
            Toast.show({type: 'error', text1: 'Files', text2: e?.message});
          }
        },
      },
    ]);

  if (!files.length && !canEdit) {
    return null;
  }

  return (
    <>
      <SectionTitle>Invitation files</SectionTitle>
      <Card>
        {files.map(file => (
          <View key={file.id} style={styles.fileRow}>
            <TouchableOpacity
              style={styles.flex}
              onPress={() => openInBrowser(file.url).catch(() => {})}
              accessibilityRole="button"
              accessibilityLabel={`Open ${file.name}`}>
              <Text style={uiStyles.text}>📄 {file.name}</Text>
              <Text style={uiStyles.muted}>{formatFileSize(file.size)}</Text>
            </TouchableOpacity>
            {canEdit && (
              <TouchableOpacity
                onPress={() => confirmRemove(file)}
                style={styles.remove}
                accessibilityRole="button"
                accessibilityLabel={`Remove ${file.name}`}>
                <Text style={styles.removeText}>Remove</Text>
              </TouchableOpacity>
            )}
          </View>
        ))}
        {!files.length && <Text style={uiStyles.muted}>No files yet.</Text>}
        {canEdit && (
          <View style={styles.buttonRow}>
            <Button
              title="Add photo"
              variant="secondary"
              style={styles.flex}
              loading={adding}
              onPress={() => upload(pickImages)}
            />
            {isDocumentPickerAvailable() && (
              <Button
                title="Add document"
                variant="secondary"
                style={styles.flex}
                disabled={adding}
                onPress={() => upload(pickDocuments)}
              />
            )}
          </View>
        )}
      </Card>
    </>
  );
};

const Attendees = ({event, owner, onInvite}) => {
  const {data} = useGetEventAttendeesQuery(event.id, {refetchOnMountOrArgChange: true});
  const joined = data?.joined ?? event.attendee_count ?? 0;
  const list = data?.attendees || [];
  return (
    <>
      <SectionTitle>Attendees</SectionTitle>
      <Card>
        <Row strong label="Joined" value={String(joined)} />
        {owner &&
          list.map(a => (
            <Row
              key={a.partner_id}
              label={a.name}
              value={a.state === 'joined' ? `Joined${a.via === 'link' ? ' (link)' : ''}` : 'Invited'}
            />
          ))}
        {owner && onInvite && (
          <Button title="Invite people" variant="secondary" onPress={onInvite} />
        )}
      </Card>
    </>
  );
};

const PeopleMet = ({eventId}) => {
  const {data = []} = useGetEventPeopleQuery(eventId, {refetchOnMountOrArgChange: true});
  if (!data.length) {
    return null;
  }
  return (
    <>
      <SectionTitle>Cards exchanged at this event</SectionTitle>
      <Card>
        {data.map(p => (
          <Row
            key={`${p.direction}-${p.log_id}`}
            label={`${p.direction === 'received' ? '⬇ From' : '⬆ To'} ${p.person_name}`}
            value={p.business_name}
          />
        ))}
      </Card>
    </>
  );
};

const Stats = ({eventId, owner}) => {
  const {data, error} = useGetEventStatsQuery(eventId, {refetchOnMountOrArgChange: true});
  if (error) {
    return error.errorCode === 'plan_feature' ? (
      <>
        <SectionTitle>Statistics</SectionTitle>
        <Card>
          <Text style={uiStyles.muted}>Event statistics are part of plans with analytics.</Text>
        </Card>
      </>
    ) : null;
  }
  if (!data) {
    return null;
  }
  return (
    <>
      <SectionTitle>Statistics</SectionTitle>
      <Card>
        <Row label="Cards you shared" value={String(data.cards_shared ?? 0)} />
        <Row label="Cards you received" value={String(data.cards_received ?? 0)} />
        <Row label="People met" value={String(data.people_met ?? 0)} />
        <Row label="Public scans" value={String(data.public_scans ?? 0)} />
        {owner && data.cards_exchanged_total != null && (
          <Row strong label="Cards exchanged (everyone)" value={String(data.cards_exchanged_total)} />
        )}
        {(data.by_business || []).map(b => (
          <Row key={b.business_id} label={b.business_name} value={`${b.shares} shares`} />
        ))}
      </Card>
    </>
  );
};

export default function EventDetailScreen({route, navigation}) {
  const eventId = route.params?.eventId;
  const invited = !!route.params?.invited;
  const dispatch = useDispatch();
  const {data: event, error, isLoading, isFetching, refetch} = useGetEventQuery(eventId, {
    skip: !eventId,
    refetchOnMountOrArgChange: true,
  });
  const [setState, {isLoading: changing}] = useSetEventStateMutation();
  const [join, {isLoading: joining}] = useJoinEventMutation();
  const [leave, {isLoading: leaving}] = useLeaveEventMutation();
  const [shareOpen, setShareOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  if (isLoading) {
    return (
      <View style={uiStyles.screen}>
        <LoadingState />
      </View>
    );
  }
  if (error || !event) {
    return (
      <View style={uiStyles.screen}>
        <ErrorState message={error?.message || 'Event not found.'} onRetry={refetch} />
      </View>
    );
  }

  const owner = isOwner(event);
  const actions = owner ? ownerActions(event) : {};
  const state = eventStateInfo(event.state);
  const closed = event.state === 'cancelled' || event.state === 'done';

  const changeState = async (next, confirmText) => {
    const run = async () => {
      try {
        const {message} = await setState({eventId, state: next}).unwrap();
        Toast.show({type: 'success', text1: 'Event', text2: message || 'Event updated'});
      } catch (e) {
        Toast.show({type: 'error', text1: 'Event', text2: e?.message});
      }
    };
    if (!confirmText) {
      run();
      return;
    }
    Alert.alert(confirmText.title, confirmText.text, [
      {text: 'Keep', style: 'cancel'},
      {text: confirmText.action, style: 'destructive', onPress: run},
    ]);
  };

  const onDelete = () =>
    Alert.alert('Delete this event?', 'This can’t be undone.', [
      {text: 'Keep', style: 'cancel'},
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => {
          setDeleting(true);
          dispatch(deleteEvent({event_id: eventId}))
            .unwrap()
            .then(() => navigation.goBack())
            .catch(() => setDeleting(false)); // the thunk shows the message
        },
      },
    ]);

  const onAccept = async () => {
    try {
      const {message} = await join({event_id: eventId}).unwrap();
      Toast.show({type: 'success', text1: event.name, text2: message});
      navigation.setParams({invited: false});
      refetch();
    } catch (e) {
      Toast.show({type: 'error', text1: 'Event', text2: e?.message});
    }
  };

  const onLeave = () =>
    Alert.alert('Leave this event?', 'You won’t get reminders for it any more.', [
      {text: 'Stay', style: 'cancel'},
      {
        text: 'Leave',
        style: 'destructive',
        onPress: async () => {
          try {
            const {message} = await leave(eventId).unwrap();
            Toast.show({type: 'success', text1: 'Event', text2: message});
            navigation.goBack();
          } catch (e) {
            Toast.show({type: 'error', text1: 'Event', text2: e?.message});
          }
        },
      },
    ]);

  return (
    <ScrollView
      style={uiStyles.screen}
      contentContainerStyle={uiStyles.content}
      refreshControl={
        <RefreshControl refreshing={isFetching} onRefresh={refetch} tintColor={colors.gold} />
      }>
      {invited && !owner && !closed && (
        <Banner
          title="You're invited"
          text={`${event.organiser_partner_name || 'The organiser'} invited you to this event.`}
          actionTitle="Accept invitation"
          onAction={onAccept}
        />
      )}

      <Card highlighted>
        <View style={styles.header}>
          <Text style={[uiStyles.title, styles.flex]}>{event.name}</Text>
          <Pill label={state.label} tone={state.tone} />
        </View>
        <Text style={uiStyles.muted}>
          {owner ? 'You are the organiser' : `Organised by ${event.organiser_partner_name || event.event_organiser}`}
        </Text>
        <Row label="Date" value={formatDate(event.event_date)} />
        {!!event.event_type && <Row label="Type" value={eventTypeLabel(event.event_type)} />}
        {!!event.event_organiser && <Row label="Organiser" value={event.event_organiser} />}
        {!!event.event_address && <Row label="Venue" value={event.event_address} />}
        {!!event.description && (
          <Text style={[uiStyles.text, styles.description]}>{event.description}</Text>
        )}
        {!closed && (
          <Button title="Share event" onPress={() => setShareOpen(true)} />
        )}
      </Card>

      {owner && (actions.edit || actions.confirm || actions.backToDraft || actions.cancel) && (
        <Card>
          {actions.edit && (
            <Button
              title="Edit details"
              variant="secondary"
              onPress={() => navigation.navigate('UpdateEvents', {id: eventId})}
            />
          )}
          {actions.confirm && (
            <Button
              title="Confirm event"
              loading={changing}
              onPress={() => changeState('confirmed')}
            />
          )}
          {actions.backToDraft && (
            <Button
              title="Move back to draft"
              variant="secondary"
              loading={changing}
              onPress={() => changeState('draft')}
            />
          )}
          {actions.cancel && (
            <Button
              title="Cancel event"
              variant="secondary"
              loading={changing}
              onPress={() =>
                changeState('cancelled', {
                  title: 'Cancel this event?',
                  text: 'Attendees will see it as cancelled. A cancelled event can’t be deleted or reopened.',
                  action: 'Cancel event',
                })
              }
            />
          )}
        </Card>
      )}

      <Files event={event} canEdit={owner && actions.addFiles} />

      <Attendees
        event={event}
        owner={owner}
        onInvite={
          owner && actions.invite
            ? () => navigation.navigate(EVENT_SCREENS.INVITE, {eventId})
            : null
        }
      />

      <PeopleMet eventId={eventId} />
      <Stats eventId={eventId} owner={owner} />

      {owner && actions.delete && (
        <Button title="Delete event" variant="secondary" onPress={onDelete} loading={deleting} />
      )}
      {!owner && !invited && (
        <Button title="Leave event" variant="secondary" onPress={onLeave} loading={leaving} />
      )}
      {joining && <LoadingState text="Joining…" />}

      <EventShareSheet eventId={eventId} visible={shareOpen} onClose={() => setShareOpen(false)} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  header: {flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginBottom: spacing.xs},
  flex: {flex: 1},
  description: {marginTop: spacing.sm},
  fileRow: {flexDirection: 'row', alignItems: 'center', minHeight: 48, gap: spacing.sm},
  remove: {padding: spacing.sm},
  removeText: {color: colors.status_red, fontSize: fontSize.paragraph_2, fontWeight: '600'},
  buttonRow: {flexDirection: 'row', gap: spacing.sm},
});
