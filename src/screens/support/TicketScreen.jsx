// One ticket: the conversation, attachments, reply, solve / reopen (§2.14).
// Buttons follow can_reply / can_solve / can_reopen from the server.
import React, {useState} from 'react';
import {
  View,
  Text,
  TextInput,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
} from 'react-native';
import Toast from 'react-native-toast-message';

import {
  useGetTicketQuery,
  useReplyTicketMutation,
  useSolveTicketMutation,
  useReopenTicketMutation,
  useGetTicketAttachmentMutation,
} from '../../api/thumpsApi';
import {API_BASE_URL} from '../../config/env';
import {
  Card,
  Pill,
  Button,
  Banner,
  LoadingState,
  ErrorState,
  uiStyles,
} from '../../components/account/ui';
import {ACCOUNT_SCREENS} from '../../navigation/navigationRef';
import {openInBrowser} from '../../utils/openWebsite';
import {saveBase64File} from '../../utils/saveFile';
import {formatDate} from '../../utils/format';
import {colors} from '../../theme/colors';
import {spacing} from '../../theme/spacing';
import {fontSize} from '../../theme/typography';
import AttachmentPicker from './AttachmentPicker';
import {ticketStatusInfo, ticketWebUrl} from './supportLogic';
import {formatFileSize} from '../event/eventLogic';

const Message = ({message, ticketId}) => {
  const [download] = useGetTicketAttachmentMutation();
  const [busyId, setBusyId] = useState(null);
  const mine = message.from_customer;

  const open = async att => {
    setBusyId(att.id);
    try {
      const file = await download({ticketId, attachmentId: att.id}).unwrap();
      const {saved} = await saveBase64File(file.name || att.name, file.content_base64);
      if (saved) {
        Toast.show({type: 'success', text1: 'Saved', text2: `Downloads/${file.name || att.name}`});
      }
    } catch (e) {
      Toast.show({type: 'error', text1: 'Attachment', text2: e?.message});
    } finally {
      setBusyId(null);
    }
  };

  return (
    <View style={[styles.bubbleRow, mine ? styles.right : styles.left]}>
      <View style={[styles.bubble, mine ? styles.mine : styles.theirs]}>
        <Text style={styles.author}>
          {message.author} · {formatDate(message.date)}
        </Text>
        <Text style={styles.body}>{message.body}</Text>
        {(message.attachments || []).map(att => (
          <TouchableOpacity
            key={att.id}
            onPress={() => open(att)}
            disabled={busyId === att.id}
            accessibilityRole="button"
            accessibilityLabel={`Download ${att.name}`}>
            <Text style={styles.attachment}>
              📎 {att.name} · {formatFileSize(att.size)}
              {busyId === att.id ? ' …' : ''}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );
};

export default function TicketScreen({route, navigation}) {
  const ticketId = route.params?.ticketId;
  const {data: ticket, error, isLoading, isFetching, refetch} = useGetTicketQuery(ticketId, {
    skip: !ticketId,
    refetchOnMountOrArgChange: true,
  });
  const [reply, {isLoading: sending}] = useReplyTicketMutation();
  const [solve, {isLoading: solving}] = useSolveTicketMutation();
  const [reopen, {isLoading: reopening}] = useReopenTicketMutation();
  const [text, setText] = useState('');
  const [files, setFiles] = useState([]);

  if (isLoading) {
    return (
      <View style={uiStyles.screen}>
        <LoadingState />
      </View>
    );
  }
  if (error || !ticket) {
    return (
      <View style={uiStyles.screen}>
        <ErrorState message={error?.message || 'Ticket not found.'} onRetry={refetch} />
      </View>
    );
  }

  const status = ticketStatusInfo(ticket.status);
  const webUrl = ticketWebUrl(API_BASE_URL, ticket.url);

  const run = async (action, arg) => {
    try {
      const {message} = await action(arg).unwrap();
      Toast.show({type: 'success', text1: ticket.number, text2: message});
      return true;
    } catch (e) {
      Toast.show({type: 'error', text1: ticket.number, text2: e?.message});
      return false;
    }
  };

  const send = async () => {
    if (!text.trim()) {
      Toast.show({type: 'error', text1: ticket.number, text2: 'Please write a message.'});
      return;
    }
    const ok = await run(reply, {
      ticketId,
      message: text.trim(),
      files: files.map(f => ({filename: f.filename, data: f.data})),
    });
    if (ok) {
      setText('');
      setFiles([]);
    }
  };

  return (
    <KeyboardAvoidingView
      style={uiStyles.screen}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}>
      <ScrollView
        contentContainerStyle={uiStyles.content}
        keyboardShouldPersistTaps="handled"
        refreshControl={
          <RefreshControl refreshing={isFetching} onRefresh={refetch} tintColor={colors.gold} />
        }>
        <Card highlighted>
          <View style={styles.header}>
            <Text style={uiStyles.muted}>{ticket.number}</Text>
            <Pill label={status.label} tone={status.tone} />
          </View>
          <Text style={uiStyles.title}>{ticket.subject}</Text>
          <Text style={uiStyles.muted}>
            {ticket.topic_label}
            {ticket.link?.label ? ` · ${ticket.link.label}` : ''}
            {` · opened ${formatDate(ticket.opened_on)}`}
          </Text>
          {!!webUrl && (
            <TouchableOpacity
              onPress={() => openInBrowser(webUrl).catch(() => {})}
              accessibilityRole="link">
              <Text style={styles.link}>Open on the web ›</Text>
            </TouchableOpacity>
          )}
        </Card>

        {ticket.status === 'waiting' && (
          <Banner title="We need your reply" text="Our team asked you something below." />
        )}

        {(ticket.messages || []).map(m => (
          <Message key={m.id} message={m} ticketId={ticketId} />
        ))}

        {ticket.can_reply && (
          <Card>
            <TextInput
              value={text}
              onChangeText={setText}
              multiline
              textAlignVertical="top"
              placeholder={ticket.status === 'resolved' ? 'Still a problem? Write to us…' : 'Write a reply…'}
              placeholderTextColor={colors.textSecondary}
              style={styles.input}
              accessibilityLabel="Reply"
            />
            <AttachmentPicker files={files} onChange={setFiles} disabled={sending} />
            <Button title="Send reply" onPress={send} loading={sending} disabled={!text.trim()} />
          </Card>
        )}

        {ticket.can_solve && (
          <Button
            title="My problem is solved"
            variant="secondary"
            loading={solving}
            onPress={() => run(solve, ticketId)}
          />
        )}
        {ticket.can_reopen && (
          <Button
            title="Reopen ticket"
            variant="secondary"
            loading={reopening}
            onPress={() => run(reopen, ticketId)}
          />
        )}
        {ticket.status === 'closed' && (
          <>
            <Text style={[uiStyles.muted, styles.note]}>
              This ticket is closed. If you still need help, raise a new ticket.
            </Text>
            <Button
              title="Raise a new ticket"
              onPress={() =>
                navigation.replace(ACCOUNT_SCREENS.SUPPORT_NEW, {
                  topic: ticket.topic,
                  subject: ticket.subject,
                  link: ticket.link ? {type: ticket.link.type, id: ticket.link.id} : null,
                })
              }
            />
          </>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  header: {flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.xs},
  link: {color: colors.gold, fontWeight: '700', fontSize: fontSize.paragraph_2, marginTop: spacing.sm},
  bubbleRow: {flexDirection: 'row', marginBottom: spacing.sm},
  left: {justifyContent: 'flex-start'},
  right: {justifyContent: 'flex-end'},
  bubble: {maxWidth: '85%', borderRadius: 14, padding: spacing.md, borderWidth: 1},
  mine: {backgroundColor: colors.surface, borderColor: colors.goldDark},
  theirs: {backgroundColor: colors.secondary, borderColor: colors.border},
  author: {fontSize: fontSize.paragraph_3, color: colors.textSecondary, marginBottom: spacing.xs},
  body: {fontSize: fontSize.paragraph_2, color: colors.text_color_1},
  attachment: {color: colors.gold, fontSize: fontSize.paragraph_3, marginTop: spacing.sm},
  input: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    minHeight: 90,
    color: colors.text_color_1,
    fontSize: fontSize.paragraph_2,
    backgroundColor: colors.surface,
    marginBottom: spacing.sm,
  },
  note: {marginTop: spacing.md, textAlign: 'center'},
});
