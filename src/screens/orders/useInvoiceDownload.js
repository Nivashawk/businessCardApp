// Downloads an invoice PDF (/api/invoices/<id>/pdf, base64) and saves it.
// Falls back to the invoice's `pdf_url` in the browser when the server can't
// render the PDF (`pdf_unavailable`) or the file can't be written.
// `pdf_url` carries a private access key: never log it.
import {useState} from 'react';
import Toast from 'react-native-toast-message';

import {useGetInvoicePdfMutation} from '../../api/thumpsApi';
import {openInBrowser} from '../../utils/openWebsite';
import {saveBase64File, safeFileName} from '../../utils/saveFile';

const invoiceName = (filename, invoice) =>
  filename || `${invoice?.number || 'invoice'}.pdf`;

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
      const name = safeFileName(invoiceName(data.filename, invoice));
      const {saved} = await saveBase64File(name, data.content_base64);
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
