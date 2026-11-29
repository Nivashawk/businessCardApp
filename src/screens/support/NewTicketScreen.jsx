// Raise a ticket (§2.14 create): topic, subject, description, optional link
// to an order / NFC card / withdrawal, up to 5 attachments.
// Params (all optional) prefill the form, e.g. from an order or a card:
//   {topic, subject, link: {type, id}}
import React, {useState} from 'react';
import {
  View,
  Text,
  TextInput,
  ScrollView,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
} from 'react-native';
import Toast from 'react-native-toast-message';

import {useGetSupportTopicsQuery, useCreateTicketMutation} from '../../api/thumpsApi';
import {Card, Button, LoadingState, ErrorState, uiStyles} from '../../components/account/ui';
import {ACCOUNT_SCREENS} from '../../navigation/navigationRef';
import {colors} from '../../theme/colors';
import {spacing} from '../../theme/spacing';
import {fontSize} from '../../theme/typography';
import AttachmentPicker from './AttachmentPicker';
import {LINK_TYPES, MAX_SUBJECT, validateTicket, ticketParams} from './supportLogic';

const Chip = ({label, selected, onPress}) => (
  <TouchableOpacity
    onPress={onPress}
    style={[styles.chip, selected && styles.chipOn]}
    accessibilityRole="radio"
    accessibilityState={{selected}}>
    <Text style={[styles.chipText, selected && styles.chipTextOn]}>{label}</Text>
  </TouchableOpacity>
);

export default function NewTicketScreen({route, navigation}) {
  const prefill = route.params || {};
  const {data, error, isLoading, refetch} = useGetSupportTopicsQuery();
  const [createTicket, {isLoading: sending}] = useCreateTicketMutation();

  const [form, setForm] = useState({
    topic: prefill.topic || '',
    subject: prefill.subject || '',
    description: '',
    link: prefill.link || null,
  });
  const [linkType, setLinkType] = useState(prefill.link?.type || null);
  const [files, setFiles] = useState([]);
  const [errors, setErrors] = useState({});

  const set = key => value => {
    setForm(f => ({...f, [key]: value}));
    setErrors(e => ({...e, [key]: undefined}));
  };

  const submit = async () => {
    const found = validateTicket(form);
    setErrors(found);
    if (Object.keys(found).length) {
      return;
    }
    try {
      const {ticket, message} = await createTicket(ticketParams(form, files)).unwrap();
      Toast.show({type: 'success', text1: 'Ticket sent', text2: message});
      navigation.replace(ACCOUNT_SCREENS.SUPPORT_TICKET, {ticketId: ticket.id});
    } catch (e) {
      Toast.show({type: 'error', text1: 'Support', text2: e?.message});
    }
  };

  if (isLoading) {
    return (
      <View style={uiStyles.screen}>
        <LoadingState />
      </View>
    );
  }
  if (error) {
    return (
      <View style={uiStyles.screen}>
        <ErrorState message={error.message} onRetry={refetch} />
      </View>
    );
  }

  const links = data.links || {};
  const linkChoices = LINK_TYPES.filter(t => (links[t.key] || []).length > 0);

  return (
    <KeyboardAvoidingView
      style={uiStyles.screen}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={uiStyles.content} keyboardShouldPersistTaps="handled">
        <Card>
          <Text style={styles.label}>What is it about?</Text>
          <View style={styles.chips} accessibilityRole="radiogroup">
            {data.topics.map(t => (
              <Chip
                key={t.code}
                label={t.label}
                selected={form.topic === t.code}
                onPress={() => set('topic')(t.code)}
              />
            ))}
          </View>
          {!!errors.topic && <Text style={styles.error}>{errors.topic}</Text>}

          {linkChoices.length > 0 && (
            <>
              <Text style={[styles.label, styles.gapTop]}>Is it about one of these? (optional)</Text>
              <View style={styles.chips}>
                <Chip
                  label="No"
                  selected={!linkType}
                  onPress={() => {
                    setLinkType(null);
                    set('link')(null);
                  }}
                />
                {linkChoices.map(t => (
                  <Chip
                    key={t.key}
                    label={t.label}
                    selected={linkType === t.key}
                    onPress={() => {
                      setLinkType(t.key);
                      set('link')(null);
                    }}
                  />
                ))}
              </View>
              {!!linkType && (
                <View style={styles.chips}>
                  {(links[linkType] || []).map(r => (
                    <Chip
                      key={r.id}
                      label={r.label}
                      selected={form.link?.type === linkType && form.link?.id === r.id}
                      onPress={() => set('link')({type: linkType, id: r.id})}
                    />
                  ))}
                </View>
              )}
            </>
          )}
        </Card>

        <Card>
          <Text style={styles.label}>Subject</Text>
          <TextInput
            value={form.subject}
            onChangeText={set('subject')}
            maxLength={MAX_SUBJECT}
            placeholder="For example: Card does not open on my phone"
            placeholderTextColor={colors.textSecondary}
            style={[styles.input, !!errors.subject && styles.inputError]}
            accessibilityLabel="Subject"
          />
          {!!errors.subject && <Text style={styles.error}>{errors.subject}</Text>}

          <Text style={[styles.label, styles.gapTop]}>Describe the problem</Text>
          <TextInput
            value={form.description}
            onChangeText={set('description')}
            multiline
            textAlignVertical="top"
            placeholder="What happened, and what did you expect?"
            placeholderTextColor={colors.textSecondary}
            style={[styles.input, styles.multiline, !!errors.description && styles.inputError]}
            accessibilityLabel="Description"
          />
          {!!errors.description && <Text style={styles.error}>{errors.description}</Text>}

          <View style={styles.gapTop}>
            <AttachmentPicker files={files} onChange={setFiles} disabled={sending} />
          </View>
        </Card>

        <Button title="Send ticket" onPress={submit} loading={sending} />
        {data.replyHours != null && (
          <Text style={[uiStyles.muted, styles.note]}>
            We usually reply within {data.replyHours} hours. You'll get a notification and an
            e-mail.
          </Text>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  label: {fontSize: fontSize.paragraph_2, fontWeight: '600', color: colors.gold, marginBottom: spacing.sm},
  gapTop: {marginTop: spacing.md},
  chips: {flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm},
  chip: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 999,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    minHeight: 40,
    justifyContent: 'center',
  },
  chipOn: {backgroundColor: colors.gold, borderColor: colors.gold},
  chipText: {color: colors.text_color_1, fontSize: fontSize.paragraph_3},
  chipTextOn: {color: colors.background, fontWeight: '700'},
  input: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    paddingHorizontal: spacing.md,
    paddingVertical: Platform.OS === 'ios' ? 12 : 8,
    color: colors.text_color_1,
    fontSize: fontSize.paragraph_2,
    backgroundColor: colors.surface,
  },
  multiline: {minHeight: 120},
  inputError: {borderColor: colors.status_red},
  error: {color: colors.status_red, fontSize: fontSize.paragraph_3, marginTop: 4},
  note: {marginTop: spacing.md},
});
