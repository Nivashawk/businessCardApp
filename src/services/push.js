// Push notifications, independent of the SDK behind them (API_REFERENCE §3.5).
//
// The real provider is Firebase Cloud Messaging, registered by
// `./firebaseMessaging.js` once the package and config files are installed
// (see index.js). Without it the in-app notifications list still works.
//
// A provider implements:
//   requestPermission()          -> Promise<boolean>
//   getToken()                   -> Promise<string>
//   onTokenRefresh(cb)           -> unsubscribe
//   onMessage(cb)                -> unsubscribe   (message while the app is open)
//   onNotificationOpened(cb)     -> unsubscribe   (tap while in background)
//   getInitialNotification()     -> Promise<message|null> (tap that launched the app)
//   deleteToken()                -> Promise<void>
// A message is {title, body, data: {notification_id, kind, screen, record_id}}.

import AsyncStorage from '@react-native-async-storage/async-storage';

let provider = null;

export const registerPushProvider = p => {
  provider = p;
};

export const getPushProvider = () => provider;
export const isPushAvailable = () => !!provider;

// The user's in-app switch (on by default). Off -> the server gets "".
const PREF_KEY = '@thumps/push_enabled';

export const isPushEnabledByUser = async () => {
  try {
    return (await AsyncStorage.getItem(PREF_KEY)) !== 'false';
  } catch (e) {
    return true;
  }
};

export const setPushEnabledByUser = async enabled => {
  try {
    await AsyncStorage.setItem(PREF_KEY, enabled ? 'true' : 'false');
  } catch (e) {
    // the server-side token still decides; nothing else to do
  }
};

/** Push `data` keys are strings; turn record_id back into a number. */
export const pushTarget = message => {
  const data = message?.data || {};
  const recordId = data.record_id ? Number(data.record_id) : null;
  const notificationId = data.notification_id ? Number(data.notification_id) : null;
  return {
    screen: data.screen || null,
    recordId: Number.isFinite(recordId) ? recordId : null,
    notificationId: Number.isFinite(notificationId) ? notificationId : null,
    kind: data.kind || null,
  };
};
