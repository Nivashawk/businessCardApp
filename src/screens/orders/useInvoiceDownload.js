// Downloads an invoice PDF (/api/invoices/<id>/pdf, base64) and saves it.
// Falls back to the invoice's `pdf_url` in the browser when the server can't
// render the PDF (`pdf_unavailable`) or the file can't be written.
// `pdf_url` carries a private access key: never log it.
import {useState} from 'react';
import {Platform, Share} from 'react-native';
import RNFS from 'react-native-fs';
import Toast from 'react-native-toast-message';

import {useGetInvoicePdfMutation} from '../../api/thumpsApi';
import {openInBrowser} from '../../utils/openWebsite';

const safeName = (filename, invoice) =>
  (filename || `${invoice?.number || 'invoice'}.pdf`).replace(/[^\w.-]+/g, '_');

const writePdf = async (name, base64) => {
  if (Platform.OS === 'android') {
    // Apps may add files to Downloads without a permission on Android 11+.
    const path = `${RNFS.DownloadDirectoryPath}/${name}`;
    await RNFS.writeFile(path, base64, 'base64');
    try {
      await RNFS.scanFile(path);
    } catch (e) {
      // only affects whether it shows up in the Files app at once
    }
    return {saved: true};
  }
  const path = `${RNFS.DocumentDirectoryPath}/${name}`;
  await RNFS.writeFile(path, base64, 'base64');
  await Share.share({url: `file://${path}`, title: name});
  return {saved: false};
};

export default function useInvoiceDownload() {
  const [getPdf] = useGetInvoicePdfMutation();
  const [downloadingId, setDownloadingId] = useState(null);

  const download = async invoice => {
    if (!invoice?.id || downloadingId) {
      return;
    }
    setDownloadingId(invoice.id);
    try {
      const data = await getPdf(invoice.id).unwrap();
      if (!data?.content_base64) {
        throw new Error('pdf_unavailable');
      }
      const name = safeName(data.filename, invoice);
      const {saved} = await writePdf(name, data.content_base64);
      if (saved) {
        Toast.show({type: 'success', text1: 'Invoice saved', text2: `Downloads/${name}`});
      }
    } catch (e) {
      if (invoice.pdf_url) {
        try {
          await openInBrowser(invoice.pdf_url);
        } catch (err) {
          Toast.show({type: 'error', text1: 'Invoice', text2: 'Could not open the invoice.'});
        }
      } else {
        Toast.show({
          type: 'error',
          text1: 'Invoice',
          text2: e?.message && e.message !== 'pdf_unavailable'
            ? e.message
            : 'The invoice PDF could not be created. Please try again later.',
        });
      }
    } finally {
      setDownloadingId(null);
    }
  };

  return {download, downloadingId};
}
