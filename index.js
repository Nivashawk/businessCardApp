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
// Document picker (event files, ticket attachments): uncomment once
// @react-native-documents/picker is installed (src/services/documentPicker.js).
// import './src/services/documentPicker';
import App from './src/App';
import {name as appName} from './app.json';

AppRegistry.registerComponent(appName, () => App);
