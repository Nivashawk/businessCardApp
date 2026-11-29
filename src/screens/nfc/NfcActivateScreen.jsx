// Activate a plain NFC card (§3.4 step 3): read the link from the chip,
// scan the QR code on the back, or type the serial printed on the card.
import React, {useEffect, useRef, useState} from 'react';
import {
  View,
  Text,
  TextInput,
  ScrollView,
  Linking,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
} from 'react-native';
import {
  Camera,
  useCameraDevice,
  useCameraPermission,
  useCodeScanner,
} from 'react-native-vision-camera';
import {useIsFocused} from '@react-navigation/native';
import Toast from 'react-native-toast-message';

import {useActivateNfcCardMutation} from '../../api/thumpsApi';
import {Card, Button, uiStyles} from '../../components/account/ui';
import {
  isNfcReaderAvailable,
  isNfcSupported,
  readCardUrl,
  cancelNfcRead,
} from '../../services/nfcReader';
import {colors} from '../../theme/colors';
import {spacing} from '../../theme/spacing';
import {fontSize} from '../../theme/typography';
import {cardCodeFrom} from './nfcLogic';
import {NFC_SCREENS} from './nfcScreens';

const QrScanner = ({active, onCode}) => {
  const device = useCameraDevice('back');
  const {hasPermission, requestPermission} = useCameraPermission();
  const lastRef = useRef(null);

  useEffect(() => {
    if (!hasPermission) {
      requestPermission();
    }
  }, [hasPermission, requestPermission]);

  const codeScanner = useCodeScanner({
    codeTypes: ['qr'],
    onCodeScanned: codes => {
      const value = codes?.[0]?.value;
      // the same code is reported many times a second
      if (value && value !== lastRef.current) {
        lastRef.current = value;
        onCode(value, () => {
          lastRef.current = null;
        });
      }
    },
  });

  if (!hasPermission) {
    return (
      <View style={styles.cameraPlaceholder}>
        <Text style={[uiStyles.muted, styles.center]}>
          Allow camera access to scan the QR code on your card.
        </Text>
        <Button title="Open settings" variant="secondary" onPress={() => Linking.openSettings()} />
      </View>
    );
  }
  if (!device) {
    return (
      <View style={styles.cameraPlaceholder}>
        <Text style={uiStyles.muted}>Starting the camera…</Text>
      </View>
    );
  }
  return (
    <View style={styles.camera}>
      <Camera
        style={StyleSheet.absoluteFill}
        device={device}
        isActive={active}
        codeScanner={codeScanner}
      />
      <View style={styles.frame} pointerEvents="none" />
    </View>
  );
};

export default function NfcActivateScreen({route, navigation}) {
  const expectedCardId = route.params?.cardId || null;
  const focused = useIsFocused();
  const [activate, {isLoading}] = useActivateNfcCardMutation();
  const [nfcReady, setNfcReady] = useState(false);
  const [reading, setReading] = useState(false);
  const [serial, setSerial] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    let alive = true;
    if (isNfcReaderAvailable()) {
      isNfcSupported().then(ok => alive && setNfcReady(ok));
    }
    return () => {
      alive = false;
      cancelNfcRead();
    };
  }, []);

  const submit = async (code, retry) => {
    setError('');
    try {
      const {card, message} = await activate(code).unwrap();
      Toast.show({type: 'success', text1: 'NFC card', text2: message || 'Your card is active.'});
      navigation.replace(NFC_SCREENS.DETAIL, {cardId: card?.id ?? expectedCardId});
    } catch (e) {
      setError(e?.message || 'Could not activate the card.');
      // let the same QR code be read again, but not in a tight loop
      if (retry) {
        setTimeout(retry, 3000);
      }
    }
  };

  const onQr = (value, retry) => {
    if (isLoading) {
      return;
    }
    const code = cardCodeFrom(value);
    if (!code) {
      setError('That QR code isn’t a Thumps card. Scan the code on the back of your card.');
      // allow the user to point at the right code
      setTimeout(retry, 1500);
      return;
    }
    submit(code, retry);
  };

  const onTap = async () => {
    setError('');
    setReading(true);
    try {
      const url = await readCardUrl();
      const code = cardCodeFrom(url);
      if (!code) {
        setError('This card has no Thumps link. Scan the QR code on the back instead.');
        return;
      }
      await submit(code);
    } catch (e) {
      if (e?.message && !/cancel/i.test(e.message)) {
        setError(e.message);
      }
    } finally {
      setReading(false);
    }
  };

  const onSerial = () => {
    const code = cardCodeFrom(serial);
    if (!code) {
      setError('Enter the serial printed on the card, for example TC000012.');
      return;
    }
    submit(code);
  };

  return (
    <KeyboardAvoidingView
      style={uiStyles.screen}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={uiStyles.content} keyboardShouldPersistTaps="handled">
        {nfcReady && (
          <Card highlighted>
            <Text style={uiStyles.title}>Tap your card</Text>
            <Text style={[uiStyles.muted, styles.gap]}>
              Hold the card against the back of your phone, near the top.
            </Text>
            <Button title="Read card" onPress={onTap} loading={reading || isLoading} />
          </Card>
        )}

        <Card>
          <Text style={uiStyles.title}>{nfcReady ? 'Or scan the QR code' : 'Scan the QR code'}</Text>
          <Text style={[uiStyles.muted, styles.gap]}>
            Point the camera at the QR code on the back of your card.
          </Text>
          <QrScanner active={focused && !isLoading && !reading} onCode={onQr} />
        </Card>

        {!!error && (
          <Text style={styles.error} accessibilityLiveRegion="polite">
            {error}
          </Text>
        )}

        <Card>
          <Text style={uiStyles.text}>Or type the serial printed on the card</Text>
          <TextInput
            value={serial}
            onChangeText={t => {
              setSerial(t.toUpperCase());
              setError('');
            }}
            placeholder="TC000012"
            placeholderTextColor={colors.textSecondary}
            autoCapitalize="characters"
            autoCorrect={false}
            style={styles.input}
            accessibilityLabel="Card serial"
          />
          <Button
            title="Activate"
            variant="secondary"
            onPress={onSerial}
            loading={isLoading && !reading}
            disabled={!serial}
          />
        </Card>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  gap: {marginTop: spacing.xs, marginBottom: spacing.md},
  camera: {
    height: 260,
    borderRadius: 12,
    overflow: 'hidden',
    backgroundColor: 'black',
    alignItems: 'center',
    justifyContent: 'center',
  },
  frame: {
    width: 180,
    height: 180,
    borderWidth: 3,
    borderColor: colors.gold,
    borderRadius: 16,
  },
  cameraPlaceholder: {
    height: 200,
    borderRadius: 12,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.md,
    gap: spacing.sm,
  },
  center: {textAlign: 'center'},
  input: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    paddingHorizontal: spacing.md,
    paddingVertical: Platform.OS === 'ios' ? 12 : 8,
    color: colors.text_color_1,
    fontSize: fontSize.paragraph_1,
    letterSpacing: 2,
    backgroundColor: colors.surface,
    marginVertical: spacing.sm,
  },
  error: {
    color: colors.status_red,
    fontSize: fontSize.paragraph_2,
    marginBottom: spacing.md,
    textAlign: 'center',
  },
});
