// Opens website pages in the system browser (not a WebView: Razorpay's UPI and
// bank pages need a real browser, API_REFERENCE §2.9).
import {Linking} from 'react-native';

/**
 * Opens a URL. The one-time sign-in links work once and only for
 * `expires_in` seconds, so call this right after receiving them.
 * Never log the URL: it may carry a one-time token or an access key.
 */
export const openInBrowser = async url => {
  if (!url) {
    throw new Error('The link is missing. Please try again.');
  }
  await Linking.openURL(url);
};
