// Saves a base64 file from the API on the phone.
// Android: into Downloads (allowed without a permission on Android 11+).
// iOS: into the app's Documents, then the share sheet ("Save to Files" etc.).
import {Platform, Share} from 'react-native';
import RNFS from 'react-native-fs';

export const safeFileName = (name, fallback = 'file') =>
  String(name || fallback).replace(/[^\w.-]+/g, '_');

/** @returns {Promise<{saved: boolean, path: string}>} saved = in Downloads (Android) */
export const saveBase64File = async (name, base64) => {
  const fileName = safeFileName(name);
  if (Platform.OS === 'android') {
    const path = `${RNFS.DownloadDirectoryPath}/${fileName}`;
    await RNFS.writeFile(path, base64, 'base64');
    try {
      await RNFS.scanFile(path);
    } catch (e) {
      // only affects whether it shows up in the Files app at once
    }
    return {saved: true, path};
  }
  const path = `${RNFS.DocumentDirectoryPath}/${fileName}`;
  await RNFS.writeFile(path, base64, 'base64');
  await Share.share({url: `file://${path}`, title: fileName});
  return {saved: false, path};
};
