// Reads the link on a Thumps NFC card, independent of the library behind it.
//
// The real reader (react-native-nfc-manager) is registered by
// `./nfcManagerReader.js`, which is only imported once that package is
// installed (see index.js). Until then `isNfcReaderAvailable()` is false and
// cards are activated by scanning the QR code on the back instead.
//
// A reader implements:
//   isSupported() -> Promise<boolean>   (hardware present and switched on)
//   readUrl()     -> Promise<string>    (the first URL on the tag)
//   cancel()      -> Promise<void>

let reader = null;

export const registerNfcReader = r => {
  reader = r;
};

export const isNfcReaderAvailable = () => !!reader;

export const isNfcSupported = async () => {
  if (!reader) {
    return false;
  }
  try {
    return await reader.isSupported();
  } catch (e) {
    return false;
  }
};

export const readCardUrl = () => {
  if (!reader) {
    return Promise.reject(new Error('NFC reading is not available in this version of the app.'));
  }
  return reader.readUrl();
};

export const cancelNfcRead = async () => {
  try {
    await reader?.cancel();
  } catch (e) {
    // nothing to cancel
  }
};
