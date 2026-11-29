// Document picker provider based on @react-native-documents/picker.
//
// NOT IMPORTED YET. To switch it on:
//   1. npm install @react-native-documents/picker && cd ios && pod install
//   2. Uncomment `import './src/services/documentPicker';` in index.js.
// Used for event invitation files now and support ticket attachments (M7).

import {pick, keepLocalCopy, types} from '@react-native-documents/picker';
import RNFS from 'react-native-fs';
import {registerDocumentPicker} from './filePicker';

registerDocumentPicker({
  async pick() {
    const picked = await pick({
      allowMultiSelection: true,
      type: [types.pdf, types.images, types.doc, types.docx, types.plainText],
    });
    // content:// and iCloud files must be copied before they can be read
    const copies = await keepLocalCopy({
      files: picked.map(f => ({uri: f.uri, fileName: f.name || 'file'})),
      destination: 'cachesDirectory',
    });
    const files = [];
    for (let i = 0; i < picked.length; i += 1) {
      const copy = copies[i];
      if (copy?.status !== 'success') {
        continue;
      }
      const path = decodeURIComponent(copy.localUri.replace(/^file:\/\//, ''));
      const data = await RNFS.readFile(path, 'base64');
      files.push({
        filename: picked[i].name || `file-${i + 1}`,
        data,
        size: picked[i].size || null,
        mime: picked[i].type || null,
      });
      RNFS.unlink(path).catch(() => {});
    }
    return files;
  },
});
