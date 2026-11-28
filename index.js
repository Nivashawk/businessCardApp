/**
 * @format
 */

import {AppRegistry} from 'react-native';
// Firebase phone verification: uncomment once the Firebase packages and
// config files are installed (steps in src/services/firebasePhoneAuth.js).
// import './src/services/firebasePhoneAuth';
import App from './src/App';
import {name as appName} from './app.json';

AppRegistry.registerComponent(appName, () => App);
