// Firebase Cloud Messaging provider (API_REFERENCE §2.13, §3.5).
//
// NOT IMPORTED YET. To switch it on:
//   1. npm install @react-native-firebase/app @react-native-firebase/messaging
//      (same Firebase project and config files as mobile verification, see
//      src/services/firebasePhoneAuth.js), then cd ios && pod install.
//   2. iOS: enable the Push Notifications and Background Modes > Remote
//      notifications capabilities, and upload the APNs key to Firebase.
//   3. Android 13+: add
//      <uses-permission android:name="android.permission.POST_NOTIFICATIONS" />
//      to android/app/src/main/AndroidManifest.xml.
//   4. Uncomment `import './src/services/firebaseMessaging';` in index.js
//      (it must stay above `import App` so the background handler is set
//      before the app starts).

import {PermissionsAndroid, Platform} from 'react-native';
import {
  getMessaging,
  requestPermission,
  getToken,
  deleteToken,
  onTokenRefresh,
  onMessage,
  onNotificationOpenedApp,
  getInitialNotification,
  setBackgroundMessageHandler,
  AuthorizationStatus,
} from '@react-native-firebase/messaging';
import {registerPushProvider} from './push';

const messaging = getMessaging();

// Background messages with a notification payload are shown by the system;
// nothing to do here, but a handler must exist.
setBackgroundMessageHandler(messaging, async () => {});

const toMessage = remote =>
  remote
    ? {
        title: remote.notification?.title || '',
        body: remote.notification?.body || '',
        data: remote.data || {},
      }
    : null;

registerPushProvider({
  async requestPermission() {
    if (Platform.OS === 'android' && Platform.Version >= 33) {
      const result = await PermissionsAndroid.request(
        PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS,
      );
      if (result !== PermissionsAndroid.RESULTS.GRANTED) {
        return false;
      }
    }
    const status = await requestPermission(messaging);
    return (
      status === AuthorizationStatus.AUTHORIZED ||
      status === AuthorizationStatus.PROVISIONAL
    );
  },
  getToken: () => getToken(messaging),
  deleteToken: () => deleteToken(messaging),
  onTokenRefresh: cb => onTokenRefresh(messaging, cb),
  onMessage: cb => onMessage(messaging, remote => cb(toMessage(remote))),
  onNotificationOpened: cb =>
    onNotificationOpenedApp(messaging, remote => cb(toMessage(remote))),
  getInitialNotification: async () => toMessage(await getInitialNotification(messaging)),
});
