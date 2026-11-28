/**
 * @format
 */

import {AppRegistry} from 'react-native';
// Firebase phone verification: uncomment once the Firebase packages and
// config files are installed (steps in src/services/firebasePhoneAuth.js).
// import './src/services/firebasePhoneAuth';
// NFC card reading: uncomment once react-native-nfc-manager is installed
// (steps in src/services/nfcManagerReader.js).
// import './src/services/nfcManagerReader';
// Push notifications: uncomment once @react-native-firebase/messaging is
// installed (steps in src/services/firebaseMessaging.js).
// import './src/services/firebaseMessaging';
import App from './src/App';
import {name as appName} from './app.json';

AppRegistry.registerComponent(appName, () => App);
