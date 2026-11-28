// Phone-number verification, independent of the SDK behind it.
//
// The real provider is Firebase Phone Authentication (API_REFERENCE §3.7),
// registered by `./firebasePhoneAuth.js`. That file is only imported once the
// Firebase packages and config files are installed (see index.js), so the app
// keeps building without them. Until then `isPhoneAuthAvailable()` is false and
// only the test-server code (`111111`) can verify a number.
//
// A provider implements:
//   sendCode(e164, {onAutoVerified}) -> Promise<handle>
//       onAutoVerified(idToken) is called if Android verifies the SMS by itself
//   confirmCode(handle, code)        -> Promise<idToken>
//   signOut()                        -> Promise<void>

import {IS_TEST_SERVER} from '../config/env';

let provider = null;

export const registerPhoneAuthProvider = p => {
  provider = p;
};

export const isPhoneAuthAvailable = () => !!provider;

/** Test databases accept `test_code: 111111` instead of a Firebase token. */
export const TEST_CODE = '111111';
export const isTestVerificationAllowed = () =>
  // eslint-disable-next-line no-undef
  !!IS_TEST_SERVER && typeof __DEV__ !== 'undefined' && __DEV__;

const unavailable = () => {
  const e = new Error('Mobile verification is not available in this version of the app yet.');
  e.code = 'unavailable';
  return e;
};

export const sendCode = async (e164, options = {}) => {
  if (!provider) {
    throw unavailable();
  }
  return provider.sendCode(e164, options);
};

export const confirmCode = async (handle, code) => {
  if (!provider) {
    throw unavailable();
  }
  return provider.confirmCode(handle, code);
};

/** Always sign out of the SDK afterwards: the Thumps login stays the e-mail OTP. */
export const signOutPhoneAuth = async () => {
  try {
    await provider?.signOut();
  } catch (e) {
    // nothing to do: the Firebase session is not used for anything else
  }
};

// Messages for the SDK's error codes (Firebase names them auth/...).
const MESSAGES = {
  'auth/invalid-phone-number': 'This is not a valid mobile number.',
  'auth/missing-phone-number': 'Please enter your mobile number.',
  'auth/too-many-requests': 'Too many attempts. Please wait a while and try again.',
  'auth/quota-exceeded': 'Too many attempts. Please wait a while and try again.',
  'auth/invalid-verification-code': 'That code is not right. Please check the SMS and try again.',
  'auth/code-expired': 'This code has expired. Please ask for a new one.',
  'auth/session-expired': 'This code has expired. Please ask for a new one.',
  'auth/network-request-failed': 'No internet connection. Please try again.',
  'auth/app-not-authorized': 'Mobile verification is not set up for this app yet.',
};

export const phoneAuthErrorMessage = error =>
  MESSAGES[error?.code] ||
  (error?.code === 'unavailable' ? error.message : null) ||
  'We could not send or check the code. Please try again.';

/** "+91" + "98765 43210" -> "+919876543210" */
export const toE164 = (dialCode, number) => {
  const digits = String(number || '').replace(/\D/g, '');
  const code = String(dialCode || '').replace(/[^\d+]/g, '');
  if (!digits) {
    return '';
  }
  return `${code.startsWith('+') ? code : `+${code}`}${digits}`;
};

/** Valid lengths: India 10 digits; elsewhere 6–15 (E.164 allows 15 in total). */
export const isValidLocalNumber = (dialCode, number) => {
  const digits = String(number || '').replace(/\D/g, '');
  if (dialCode === '+91') {
    return /^[6-9]\d{9}$/.test(digits);
  }
  return digits.length >= 6 && digits.length <= 15;
};

/** Splits an E.164 or typed number back into dial code and local part. */
export const splitMobile = (mobile, fallbackDial = '+91') => {
  const raw = String(mobile || '').replace(/[^\d+]/g, '');
  if (!raw) {
    return {dialCode: fallbackDial, number: ''};
  }
  if (raw.startsWith('+91') && raw.length === 13) {
    return {dialCode: '+91', number: raw.slice(3)};
  }
  if (raw.startsWith('+')) {
    // another country: we can't tell where the dial code ends, so let the
    // user pick the country and type the number again
    return {dialCode: fallbackDial, number: ''};
  }
  return {dialCode: fallbackDial, number: raw};
};
