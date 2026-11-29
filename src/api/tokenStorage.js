// Stores the login tokens (API_REFERENCE §1.4).
//
// TODO(phase-2 M0): move the tokens to secure storage (react-native-keychain)
// once the dependency is installed. Only this file has to change; callers use
// saveTokens / getTokens / clearTokens.
// Until then AsyncStorage is used, which is NOT encrypted.

import AsyncStorage from '@react-native-async-storage/async-storage';

const KEY = '@thumps/tokens';
const PARTNER_KEY = 'partner_id';

let cache = null; // in-memory copy, avoids a storage read on every request

export const saveTokens = async (reply, partnerId) => {
  const now = Date.now();
  const tokens = {
    accessToken: reply.access_token,
    refreshToken: reply.refresh_token,
    // refresh a little early (30 s) so a call does not race the expiry
    accessExpiresAt: now + Math.max(0, (reply.expires_in || 3600) - 30) * 1000,
    refreshExpiresAt: now + (reply.refresh_expires_in || 7776000) * 1000,
  };
  cache = tokens;
  await AsyncStorage.setItem(KEY, JSON.stringify(tokens));
  if (partnerId !== undefined && partnerId !== null) {
    await AsyncStorage.setItem(PARTNER_KEY, String(partnerId));
  }
  return tokens;
};

export const getTokens = async () => {
  if (cache) {
    return cache;
  }
  try {
    const stored = await AsyncStorage.getItem(KEY);
    cache = stored ? JSON.parse(stored) : null;
  } catch (e) {
    cache = null;
  }
  return cache;
};

export const getPartnerId = async () => {
  const value = await AsyncStorage.getItem(PARTNER_KEY);
  return value ? Number(value) : null;
};

export const clearTokens = async () => {
  cache = null;
  await AsyncStorage.multiRemove([KEY, PARTNER_KEY, 'isLoggedIn', 'sessionID']);
};

export const hasSession = async () => {
  const tokens = await getTokens();
  return !!(
    tokens?.refreshToken &&
    (!tokens.refreshExpiresAt || tokens.refreshExpiresAt > Date.now())
  );
};
