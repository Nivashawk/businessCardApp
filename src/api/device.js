// Device fields sent at login / registration (API_REFERENCE §1.4).
// device_id must be stable per install: a new login with the same device_id
// ends the previous login of that device, and the referral fraud checks use it.

import AsyncStorage from '@react-native-async-storage/async-storage';
import {Platform} from 'react-native';

const DEVICE_ID_KEY = '@thumps/device_id';
const FCM_KEY = '@thumps/fcm_token';

let deviceId = null;

// RFC 4122 version 4 layout; the "y" digit is 8, 9, a or b.
const uuid = () =>
  'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => {
    const r = Math.floor(Math.random() * 16);
    return (c === 'x' ? r : 8 + (r % 4)).toString(16);
  });

export const getDeviceId = async () => {
  if (deviceId) {
    return deviceId;
  }
  deviceId = await AsyncStorage.getItem(DEVICE_ID_KEY);
  if (!deviceId) {
    deviceId = uuid();
    await AsyncStorage.setItem(DEVICE_ID_KEY, deviceId);
  }
  return deviceId;
};

const getDeviceName = () => {
  const c = Platform.constants || {};
  if (Platform.OS === 'android') {
    return [c.Manufacturer, c.Model].filter(Boolean).join(' ') || 'Android';
  }
  return c.systemName ? `${c.systemName} ${c.osVersion || ''}`.trim() : 'iOS';
};

export const setFcmToken = token => AsyncStorage.setItem(FCM_KEY, token || '');

/** The Firebase push token last given to the server ('' = push off). */
export const getFcmToken = async () => (await AsyncStorage.getItem(FCM_KEY)) || '';

export const getDeviceFields = async () => {
  const fields = {
    device_id: await getDeviceId(),
    device_name: getDeviceName(),
    platform: Platform.OS === 'ios' ? 'ios' : 'android',
  };
  const fcm = await AsyncStorage.getItem(FCM_KEY);
  if (fcm) {
    fields.fcm_token = fcm;
  }
  return fields;
};
