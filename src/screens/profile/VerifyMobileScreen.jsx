// Verify the mobile number (§3.7): SMS code via the phone-auth provider
// (Firebase), then /api/profile/mobile/verify {id_token}, then sign out of
// Firebase. On test databases the code 111111 can be used instead.
import React, {useEffect, useRef, useState} from 'react';
import {
  View,
  Text,
  TextInput,
  ScrollView,
  Switch,
  Alert,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
} from 'react-native';
import Toast from 'react-native-toast-message';

import {
  useGetProfileCompletionQuery,
  useVerifyMobileMutation,
  useGetWebLoginLinkMutation,
} from '../../api/thumpsApi';
import PhoneInputBox from '../../components/inputs/phoneNumberInput';
import {Card, Button, Banner, uiStyles} from '../../components/account/ui';
import {openInBrowser} from '../../utils/openWebsite';
import {ACCOUNT, ACCOUNT_SCREENS} from '../../navigation/navigationRef';
import {
  sendCode,
  confirmCode,
  signOutPhoneAuth,
  isPhoneAuthAvailable,
  isTestVerificationAllowed,
  phoneAuthErrorMessage,
  toE164,
  isValidLocalNumber,
  splitMobile,
  TEST_CODE,
} from '../../services/phoneAuth';
import {colors} from '../../theme/colors';
import {spacing} from '../../theme/spacing';
import {fontSize} from '../../theme/typography';

const RESEND_SECONDS = 30;
const CODE_LENGTH = 6;

export default function VerifyMobileScreen({navigation, route}) {
  const {data: completion} = useGetProfileCompletionQuery();
  const [verifyMobile] = useVerifyMobileMutation();
  const [getWebLink] = useGetWebLoginLinkMutation();

  const providerReady = isPhoneAuthAvailable();
  const testAllowed = isTestVerificationAllowed();

  const initial = splitMobile(completion?.mobile_verified ? '' : completion?.mobile);
  const [dialCode, setDialCode] = useState(initial.dialCode);
  const [number, setNumber] = useState(initial.number);
  const [useTestCode, setUseTestCode] = useState(!providerReady && testAllowed);
  const [step, setStep] = useState('phone'); // 'phone' | 'code'
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [resendIn, setResendIn] = useState(0);

  const handleRef = useRef(null);
  const submittingRef = useRef(false); // auto-verify and typing can race
  const e164 = toE164(dialCode, number);

  // Fill the number typed at sign-up once the completion object arrives.
  useEffect(() => {
    if (!number && completion?.mobile && !completion.mobile_verified) {
      const s = splitMobile(completion.mobile);
      setDialCode(s.dialCode);
      setNumber(s.number);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [completion?.mobile]);

  useEffect(() => {
    if (resendIn <= 0) {
      return undefined;
    }
    const t = setTimeout(() => setResendIn(s => s - 1), 1000);
    return () => clearTimeout(t);
  }, [resendIn]);

  // Leave no Firebase session behind if the user backs out.
  useEffect(() => () => {
    handleRef.current?.unsubscribe?.();
    signOutPhoneAuth();
  }, []);

  const openSupport = async () => {
    try {
      // TODO(M7): open the in-app support ticket form instead.
      const data = await getWebLink({next: '/my/tickets'}).unwrap();
      await openInBrowser(data?.url);
    } catch (e) {
      Toast.show({type: 'error', text1: 'Support', text2: e?.message});
    }
  };

  const backToPhone = message => {
    setStep('phone');
    setCode('');
    setError(message || '');
  };

  const submitToServer = async params => {
    if (submittingRef.current) {
      return;
    }
    submittingRef.current = true;
    setBusy(true);
    setError('');
    try {
      const {message} = await verifyMobile(params).unwrap();
      Toast.show({type: 'success', text1: 'Mobile verified', text2: message});
      if (route?.params?.returnTo === 'checkout') {
        // back to the checkout the user came from (its params are kept)
        navigation.navigate(ACCOUNT, {screen: ACCOUNT_SCREENS.PLAN_CHECKOUT});
      } else {
        navigation.goBack();
      }
    } catch (e) {
      switch (e?.errorCode) {
        case 'mobile_taken':
          Alert.alert('Number already in use', e.message, [
            {text: 'Use a different number', onPress: () => backToPhone()},
            {text: 'Contact support', onPress: openSupport},
          ]);
          break;
        case 'invalid_mobile':
          backToPhone(e.message);
          break;
        case 'invalid_token':
          backToPhone(`${e.message} Please ask for a new code.`);
          break;
        default:
          setError(e?.message || 'Something went wrong. Please try again.');
      }
    } finally {
      await signOutPhoneAuth();
      submittingRef.current = false;
      setBusy(false);
    }
  };

  const onSend = async () => {
    if (!isValidLocalNumber(dialCode, number)) {
      setError(
        dialCode === '+91'
          ? 'Enter a 10-digit mobile number.'
          : 'Enter a valid mobile number.',
      );
      return;
    }
    setError('');
    setCode('');

    if (useTestCode) {
      setStep('code');
      return;
    }

    setBusy(true);
    try {
      handleRef.current?.unsubscribe?.();
      handleRef.current = await sendCode(e164, {
        onAutoVerified: idToken => submitToServer({id_token: idToken}),
      });
      setStep('code');
      setResendIn(RESEND_SECONDS);
    } catch (e) {
      setError(phoneAuthErrorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  const onConfirm = async () => {
    if (code.length !== CODE_LENGTH) {
      setError(`Enter the ${CODE_LENGTH}-digit code.`);
      return;
    }
    if (useTestCode) {
      submitToServer({test_code: code, mobile: e164});
      return;
    }
    setBusy(true);
    setError('');
    try {
      const idToken = await confirmCode(handleRef.current, code);
      setBusy(false);
      await submitToServer({id_token: idToken});
    } catch (e) {
      setError(phoneAuthErrorMessage(e));
      setBusy(false);
    }
  };

  const cannotVerify = !providerReady && !useTestCode;

  return (
    <KeyboardAvoidingView
      style={uiStyles.screen}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={uiStyles.content} keyboardShouldPersistTaps="handled">
        {cannotVerify && (
          <Banner
            title="Not available yet"
            text="Mobile verification is not available in this version of the app. You can still verify your number on the website when you pay."
          />
        )}

        {step === 'phone' ? (
          <Card>
            <Text style={uiStyles.title}>Verify your mobile</Text>
            <Text style={[uiStyles.muted, styles.gap]}>
              We'll send a 6-digit code by SMS to this number.
            </Text>
            <PhoneInputBox
              label="Mobile number"
              value={number}
              onChangeText={t => {
                setNumber(t.replace(/[^\d ]/g, ''));
                setError('');
              }}
              placeholder={dialCode === '+91' ? '98765 43210' : 'Mobile number'}
              selectedCode={dialCode}
              onSelectCode={c => setDialCode(c)}
              error={error}
            />

            {testAllowed && (
              <View style={styles.testRow}>
                <Text style={[uiStyles.muted, styles.flex]}>
                  Test server: use code {TEST_CODE} instead of an SMS
                </Text>
                <Switch
                  value={useTestCode}
                  onValueChange={setUseTestCode}
                  disabled={!providerReady}
                  trackColor={{true: colors.goldDark}}
                  thumbColor={useTestCode ? colors.gold : undefined}
                />
              </View>
            )}

            <Button
              title={useTestCode ? 'Continue' : 'Send code'}
              onPress={onSend}
              loading={busy}
              disabled={cannotVerify}
            />
          </Card>
        ) : (
          <Card>
            <Text style={uiStyles.title}>Enter the code</Text>
            <Text style={[uiStyles.muted, styles.gap]}>
              {useTestCode
                ? `Test server: enter ${TEST_CODE}.`
                : `We sent a 6-digit code to ${e164}.`}
            </Text>
            <TextInput
              value={code}
              onChangeText={t => {
                setCode(t.replace(/\D/g, '').slice(0, CODE_LENGTH));
                setError('');
              }}
              keyboardType="number-pad"
              textContentType="oneTimeCode"
              autoComplete="sms-otp"
              maxLength={CODE_LENGTH}
              autoFocus
              style={styles.codeInput}
              accessibilityLabel="Verification code"
              placeholder="••••••"
              placeholderTextColor={colors.textSecondary}
            />
            {!!error && <Text style={styles.error}>{error}</Text>}

            <Button title="Verify" onPress={onConfirm} loading={busy} />
            {!useTestCode && (
              <Button
                title={resendIn > 0 ? `Resend code in ${resendIn}s` : 'Resend code'}
                variant="secondary"
                disabled={resendIn > 0 || busy}
                onPress={onSend}
              />
            )}
            <Button
              title="Change number"
              variant="secondary"
              disabled={busy}
              onPress={() => backToPhone()}
            />
          </Card>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  gap: {marginTop: spacing.xs, marginBottom: spacing.md},
  testRow: {flexDirection: 'row', alignItems: 'center', marginBottom: spacing.sm},
  flex: {flex: 1, marginRight: spacing.sm},
  codeInput: {
    borderWidth: 1,
    borderColor: colors.gold,
    borderRadius: 12,
    color: colors.text_color_1,
    fontSize: fontSize.heading_2,
    letterSpacing: 12,
    textAlign: 'center',
    paddingVertical: spacing.md,
    marginBottom: spacing.sm,
  },
  error: {
    color: colors.status_red,
    fontSize: fontSize.paragraph_3,
    marginBottom: spacing.sm,
  },
});
