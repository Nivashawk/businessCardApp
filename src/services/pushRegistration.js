// Keeps the server's copy of this device's push token current (§3.5):
// a token when the user allows notifications, "" when they turned them off.
import {rpc} from '../api/apiClient';
import {ENDPOINTS} from '../api/endpoints';
import {normalizeResult} from '../api/normalize';
import {setFcmToken} from '../api/device';
import {getPushProvider, isPushEnabledByUser} from './push';

/**
 * @param {object} [options]
 * @param {string} [options.token] - a token from onTokenRefresh
 * @returns {Promise<{push: boolean, reason?: string}>}
 */
export const syncPushToken = async ({token} = {}) => {
  const provider = getPushProvider();
  if (!provider) {
    return {push: false, reason: 'unavailable'};
  }

  let fcmToken = '';
  let reason;
  if (await isPushEnabledByUser()) {
    const granted = await provider.requestPermission().catch(() => false);
    if (granted) {
      fcmToken = token || (await provider.getToken().catch(() => '')) || '';
    } else {
      reason = 'denied';
    }
  } else {
    reason = 'off';
  }

  await setFcmToken(fcmToken);
  try {
    const result = await rpc(ENDPOINTS.PUSH_TOKEN, {fcm_token: fcmToken});
    const {ok, data} = normalizeResult(result);
    return {push: ok ? !!data?.push : false, reason};
  } catch (e) {
    // sent again at the next refresh / login (fcm_token rides along)
    return {push: !!fcmToken, reason: 'offline'};
  }
};
