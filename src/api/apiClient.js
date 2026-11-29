// JSON-RPC client for the Thumps backend (Version 2).
//
// - Sends {"jsonrpc": "2.0", "params": {...}} and returns the `result` object.
// - Adds `Authorization: Bearer <access_token>` on every non-public route.
// - On `token_expired`: refreshes once (shared between parallel calls) and
//   retries the call once. When the login can no longer be used it clears the
//   tokens and emits SESSION_ENDED so the app returns to the login screen.

import config from '../config/env';
import {ENDPOINTS, PUBLIC_ENDPOINTS, TOKEN_ERRORS, PLAN_ERRORS} from './endpoints';
import {ApiError} from './normalize';
import {getTokens, saveTokens, clearTokens} from './tokenStorage';
import {emit, SESSION_EVENTS} from './sessionEvents';
import {getFcmToken} from './device';

const API_BASE_URL = config.API_BASE_URL;
const DEFAULT_TIMEOUT = config.DEFAULT_TIMEOUT;

const SESSION_END_CODES = new Set([TOKEN_ERRORS.INVALID, TOKEN_ERRORS.REQUIRED]);

const buildUrl = path => {
  if (path.startsWith('http')) {
    return path;
  }
  const base = API_BASE_URL.endsWith('/') ? API_BASE_URL : `${API_BASE_URL}/`;
  return base + path.replace(/^\//, '');
};

const postJson = async (url, body, headers, timeout = DEFAULT_TIMEOUT) => {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeout);
  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: {'Content-Type': 'application/json', ...headers},
      body: JSON.stringify(body),
      signal: controller.signal,
    });
    if (!response.ok) {
      // the server answers 200 for every route reply; anything else is transport level
      throw new ApiError(
        response.status === 404
          ? 'This feature is not available on the server.'
          : `Server error (${response.status}). Please try again.`,
        {errorCode: `http_${response.status}`},
      );
    }
    return await response.json();
  } catch (error) {
    if (error.name === 'AbortError') {
      throw new ApiError('The request timed out. Please try again.', {
        errorCode: 'timeout',
      });
    }
    if (error instanceof ApiError) {
      throw error;
    }
    throw new ApiError(
      'Network connection failed. Please check your internet connection.',
      {errorCode: 'network'},
    );
  } finally {
    clearTimeout(timer);
  }
};

const endSession = async () => {
  await clearTokens();
  emit(SESSION_EVENTS.SESSION_ENDED);
};

// ---- refresh (single flight) ----
let refreshPromise = null;

const doRefresh = async () => {
  const tokens = await getTokens();
  if (!tokens?.refreshToken) {
    return false;
  }
  const fcmToken = await getFcmToken();
  const json = await postJson(buildUrl(ENDPOINTS.AUTH_REFRESH), {
    jsonrpc: '2.0',
    // the push token rides along so the server's copy stays current (§2.1)
    params: {
      refresh_token: tokens.refreshToken,
      ...(fcmToken ? {fcm_token: fcmToken} : {}),
    },
  });
  const result = json?.result;
  if (result?.status === 'success' && result.access_token) {
    await saveTokens(result);
    emit(SESSION_EVENTS.TOKENS_UPDATED);
    return true;
  }
  return false;
};

export const refreshTokens = () => {
  if (!refreshPromise) {
    refreshPromise = doRefresh()
      .catch(error => {
        // network trouble: keep the tokens, the next call may succeed
        if (error?.errorCode === 'network' || error?.errorCode === 'timeout') {
          throw error;
        }
        return false;
      })
      .finally(() => {
        refreshPromise = null;
      });
  }
  return refreshPromise;
};

const authHeader = async () => {
  const tokens = await getTokens();
  return tokens?.accessToken ? {Authorization: `Bearer ${tokens.accessToken}`} : {};
};

/**
 * Calls a JSON-RPC route.
 * @param {string} path - route from ENDPOINTS
 * @param {object} params - goes into `params`
 * @param {object} [options]
 * @param {boolean} [options.public] - force no Authorization header
 * @param {number} [options.timeout]
 * @returns {Promise<object>} the `result` object
 */
export const rpc = async (path, params = {}, options = {}) => {
  const isPublic = options.public ?? PUBLIC_ENDPOINTS.has(path);
  const url = buildUrl(path);
  const body = {jsonrpc: '2.0', params};

  const send = async () => {
    const headers = isPublic ? {} : await authHeader();
    const json = await postJson(url, body, headers, options.timeout);
    if (json?.error) {
      // Odoo server error: never show data.debug to the user (§1.6)
      throw new ApiError('Something went wrong. Please try again.', {
        errorCode: 'server_error',
      });
    }
    return json?.result ?? {};
  };

  if (!isPublic) {
    // proactive refresh shortly before the access token runs out
    const tokens = await getTokens();
    if (tokens?.accessExpiresAt && tokens.accessExpiresAt < Date.now()) {
      const ok = await refreshTokens();
      if (!ok) {
        await endSession();
        throw new ApiError('Your login has expired. Please log in again.', {
          errorCode: TOKEN_ERRORS.EXPIRED,
        });
      }
    }
  }

  let result = await send();

  if (!isPublic && result?.error_code === TOKEN_ERRORS.EXPIRED) {
    const ok = await refreshTokens();
    if (!ok) {
      await endSession();
      return result;
    }
    result = await send();
  }

  if (!isPublic && SESSION_END_CODES.has(result?.error_code)) {
    await endSession();
  }

  if (PLAN_ERRORS.has(result?.error_code)) {
    emit(SESSION_EVENTS.PLAN_REFUSED, {
      message: result.message,
      feature: result.feature,
      plan: result.plan,
      errorCode: result.error_code,
    });
  }

  return result;
};

/**
 * Compatibility wrapper for the existing slices:
 * `apiClient.post('api/home', {params: {...}})` → `{result}`.
 * Existing callers keep reading `response.result`.
 */
const apiClient = {
  async post(path, data = {}, options = {}) {
    const result = await rpc(path, data?.params ?? {}, options);
    return {jsonrpc: '2.0', result};
  },
};

export default apiClient;
