// Withdraw cash points to a bank account or UPI ID (§2.10, flow §3.3).
import React, {useState} from 'react';
import {
  View,
  Text,
  TextInput,
  ScrollView,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  Alert,
  StyleSheet,
} from 'react-native';
import Toast from 'react-native-toast-message';

import {
  useGetPointsQuery,
  useGetProfileCompletionQuery,
  useRequestWithdrawalMutation,
} from '../../api/thumpsApi';
import {
  Card,
  Row,
  Button,
  Banner,
  LoadingState,
  ErrorState,
  uiStyles,
} from '../../components/account/ui';
import {ACCOUNT_SCREENS} from '../../navigation/navigationRef';
import {PROFILE_SCREENS} from '../profile/profileScreens';
import {formatMoney} from '../../utils/format';
import {colors} from '../../theme/colors';
import {spacing} from '../../theme/spacing';
import {fontSize} from '../../theme/typography';
import {validateWithdrawal, withdrawalParams, withdrawBlocker} from './pointsLogic';

const Field = ({label, error, ...props}) => (
  <View style={styles.field}>
    <Text style={styles.label}>{label}</Text>
    <TextInput
      style={[styles.input, !!error && styles.inputError]}
      placeholderTextColor={colors.textSecondary}
      accessibilityLabel={label}
      {...props}
    />
    {!!error && <Text style={styles.error}>{error}</Text>}
  </View>
);

const METHODS = [
  {key: 'upi', label: 'UPI'},
  {key: 'bank', label: 'Bank account'},
];

export default function WithdrawScreen({navigation}) {
  const pointsQuery = useGetPointsQuery();
  const completion = useGetProfileCompletionQuery();
  const [requestWithdrawal, {isLoading: sending}] = useRequestWithdrawalMutation();

  const [form, setForm] = useState({
    points: '',
    method: 'upi',
    account_holder: '',
    account_number: '',
    ifsc: '',
    upi_id: '',
  });
  const [errors, setErrors] = useState({});

  const points = pointsQuery.data;
  const w = points?.withdrawal;
  const set = key => value => {
    setForm(f => ({...f, [key]: value}));
    setErrors(e => ({...e, [key]: undefined}));
  };

  const goVerify = () =>
    navigation.navigate('Profile', {screen: PROFILE_SCREENS.VERIFY_MOBILE, params: {returnTo: null}});

  const submit = async () => {
    const found = validateWithdrawal(form, w);
    setErrors(found);
    if (Object.keys(found).length) {
      return;
    }
    const params = withdrawalParams(form);
    const amount = formatMoney(params.points * (points.point_value || 0), points.currency);
    Alert.alert(
      'Withdraw points?',
      `${params.points} points (${amount}) to ${params.method === 'upi' ? params.upi_id : `account ending ${params.account_number.slice(-4)}`}. The points are reserved now and Finance reviews the request.`,
      [
        {text: 'Cancel', style: 'cancel'},
        {
          text: 'Withdraw',
          onPress: async () => {
            try {
              const {message} = await requestWithdrawal(params).unwrap();
              Toast.show({type: 'success', text1: 'Withdrawal requested', text2: message});
              navigation.replace(ACCOUNT_SCREENS.WITHDRAWALS);
            } catch (e) {
              if (e?.errorCode === 'mobile_not_verified') {
                Alert.alert('Verify your mobile', e.message, [
                  {text: 'Later', style: 'cancel'},
                  {text: 'Verify now', onPress: goVerify},
                ]);
              } else {
                Toast.show({type: 'error', text1: 'Withdrawal', text2: e?.message});
              }
            }
          },
        },
      ],
    );
  };

  if (pointsQuery.isLoading) {
    return (
      <View style={uiStyles.screen}>
        <LoadingState />
      </View>
    );
  }
  if (pointsQuery.error) {
    return (
      <View style={uiStyles.screen}>
        <ErrorState message={pointsQuery.error.message} onRetry={pointsQuery.refetch} />
      </View>
    );
  }

  const blocker = withdrawBlocker(points);
  if (blocker) {
    return (
      <View style={uiStyles.screen}>
        <ErrorState message={blocker} />
      </View>
    );
  }

  const value = Number(form.points) * (points.point_value || 0);
  const isBank = form.method === 'bank';

  return (
    <KeyboardAvoidingView
      style={uiStyles.screen}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={uiStyles.content} keyboardShouldPersistTaps="handled">
        {completion.data?.mobile_verified === false && (
          <Banner
            title="Verify your mobile first"
            text="A verified mobile number is needed to withdraw points."
            actionTitle="Verify mobile"
            onAction={goVerify}
          />
        )}

        <Card highlighted>
          <Row label="Cash points you can withdraw" value={String(w.available_points)} />
          <Row label="Minimum" value={`${w.min_points} points`} />
          <Row label="1 point" value={formatMoney(points.point_value, points.currency)} />
        </Card>

        <Card>
          <Field
            label="Points to withdraw"
            value={form.points}
            onChangeText={t => set('points')(t.replace(/\D/g, ''))}
            keyboardType="number-pad"
            placeholder={`${w.min_points} – ${w.available_points}`}
            error={errors.points}
          />
          <View style={styles.rowBetween}>
            {!!form.points && !errors.points && (
              <Text style={uiStyles.muted}>You get {formatMoney(value, points.currency)}</Text>
            )}
            <TouchableOpacity onPress={() => set('points')(String(w.available_points))}>
              <Text style={styles.link}>Withdraw all</Text>
            </TouchableOpacity>
          </View>

          <Text style={[styles.label, styles.methodLabel]}>Pay to</Text>
          <View style={styles.segment} accessibilityRole="radiogroup">
            {METHODS.map(m => (
              <TouchableOpacity
                key={m.key}
                accessibilityRole="radio"
                accessibilityState={{selected: form.method === m.key}}
                onPress={() => set('method')(m.key)}
                style={[styles.segmentItem, form.method === m.key && styles.segmentActive]}>
                <Text
                  style={[styles.segmentText, form.method === m.key && styles.segmentTextActive]}>
                  {m.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
          {!!errors.method && <Text style={styles.error}>{errors.method}</Text>}

          {isBank ? (
            <>
              <Field
                label="Account holder name"
                value={form.account_holder}
                onChangeText={set('account_holder')}
                autoCapitalize="words"
                error={errors.account_holder}
              />
              <Field
                label="Account number"
                value={form.account_number}
                onChangeText={t => set('account_number')(t.replace(/\D/g, ''))}
                keyboardType="number-pad"
                maxLength={18}
                error={errors.account_number}
              />
              <Field
                label="IFSC"
                value={form.ifsc}
                onChangeText={t => set('ifsc')(t.toUpperCase())}
                autoCapitalize="characters"
                autoCorrect={false}
                maxLength={11}
                placeholder="SBIN0001234"
                error={errors.ifsc}
              />
            </>
          ) : (
            <Field
              label="UPI ID"
              value={form.upi_id}
              onChangeText={set('upi_id')}
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="email-address"
              placeholder="name@okbank"
              error={errors.upi_id}
            />
          )}
        </Card>

        <Button title="Request withdrawal" onPress={submit} loading={sending} />
        <Text style={[uiStyles.muted, styles.note]}>
          Finance reviews each request. You'll get a notification and an e-mail at each step.
          If a request is rejected, the points are given back.
        </Text>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  field: {marginBottom: spacing.md},
  label: {fontSize: fontSize.paragraph_2, fontWeight: '600', color: colors.gold, marginBottom: 6},
  methodLabel: {marginTop: spacing.sm},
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
  inputError: {borderColor: colors.status_red},
  error: {color: colors.status_red, fontSize: fontSize.paragraph_3, marginTop: 4},
  rowBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: -spacing.sm,
    marginBottom: spacing.sm,
  },
  link: {color: colors.gold, fontWeight: '700', fontSize: fontSize.paragraph_2, padding: spacing.xs},
  segment: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    borderRadius: 10,
    padding: 4,
    marginBottom: spacing.md,
  },
  segmentItem: {flex: 1, alignItems: 'center', paddingVertical: spacing.sm, borderRadius: 8},
  segmentActive: {backgroundColor: colors.gold},
  segmentText: {color: colors.textSecondary, fontWeight: '600', fontSize: fontSize.paragraph_2},
  segmentTextActive: {color: colors.background},
  note: {marginTop: spacing.md},
});
