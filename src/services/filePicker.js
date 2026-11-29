// Picks files for upload as {filename, data (base64), size, mime}.
//
// Images use react-native-image-crop-picker (already installed).
// Documents (PDF etc.) need a document picker: `./documentPicker.js`
// registers one once @react-native-documents/picker is installed (see
// index.js). Until then only images can be added.
import ImagePicker from 'react-native-image-crop-picker';
import {base64Bytes} from '../screens/profile/photo';

let documentProvider = null;

export const registerDocumentPicker = p => {
  documentProvider = p;
};

export const isDocumentPickerAvailable = () => !!documentProvider;

export const isPickerCancel = e =>
  e?.code === 'E_PICKER_CANCELLED' || e?.code === 'OPERATION_CANCELED' || /cancel/i.test(e?.message || '');

/** @returns {Promise<Array<{filename, data, size, mime}>>} */
export const pickImages = async () => {
  const images = await ImagePicker.openPicker({
    mediaType: 'photo',
    multiple: true,
    maxFiles: 5,
    includeBase64: true,
    compressImageQuality: 0.85,
    forceJpg: true,
  });
  return (Array.isArray(images) ? images : [images]).map((img, i) => ({
    filename: img.filename || `photo-${Date.now()}-${i + 1}.jpg`,
    data: img.data,
    size: img.size || base64Bytes(img.data),
    mime: img.mime || 'image/jpeg',
  }));
};

export const pickDocuments = async () => {
  if (!documentProvider) {
    throw new Error('Adding documents is not available in this version of the app yet.');
  }
  return documentProvider.pick();
};
