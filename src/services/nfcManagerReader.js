// NFC reader based on react-native-nfc-manager (API_REFERENCE §3.4).
//
// NOT IMPORTED YET. To switch it on:
//   1. npm install react-native-nfc-manager && cd ios && pod install
//   2. Android: add <uses-permission android:name="android.permission.NFC" />
//      and <uses-feature android:name="android.hardware.nfc" android:required="false" />
//      to android/app/src/main/AndroidManifest.xml.
//   3. iOS: enable "Near Field Communication Tag Reading" in the target's
//      capabilities and add NFCReaderUsageDescription to Info.plist, e.g.
//      "Hold your Thumps card near the phone to activate it."
//   4. Uncomment `import './src/services/nfcManagerReader';` in index.js.

import NfcManager, {NfcTech, Ndef} from 'react-native-nfc-manager';
import {registerNfcReader} from './nfcReader';

let started = false;
const ensureStarted = async () => {
  if (!started) {
    await NfcManager.start();
    started = true;
  }
};

const firstUrl = records => {
  for (const record of records || []) {
    try {
      const text = Ndef.uri.decodePayload(new Uint8Array(record.payload));
      if (/^https?:\/\//i.test(text)) {
        return text;
      }
    } catch (e) {
      // not a URI record
    }
  }
  return null;
};

registerNfcReader({
  async isSupported() {
    const supported = await NfcManager.isSupported();
    if (!supported) {
      return false;
    }
    await ensureStarted();
    return NfcManager.isEnabled ? NfcManager.isEnabled() : true;
  },

  async readUrl() {
    await ensureStarted();
    try {
      await NfcManager.requestTechnology(NfcTech.Ndef, {
        alertMessage: 'Hold your Thumps card near the top of your phone.',
      });
      const tag = await NfcManager.getTag();
      const url = firstUrl(tag?.ndefMessage);
      if (!url) {
        throw new Error('This card has no Thumps link. Scan the QR code on the back instead.');
      }
      return url;
    } finally {
      NfcManager.cancelTechnologyRequest().catch(() => {});
    }
  },

  async cancel() {
    await NfcManager.cancelTechnologyRequest();
  },
});
