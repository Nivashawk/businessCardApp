// Environment configuration.
//
// Version 2 of the backend identifies the user with a per-user login token
// (Authorization: Bearer), so the app no longer ships any database name or
// shared login. Only the server address and timeouts live here.

const development = {
  // Test server (OTP returned by /api/send_otp, test code 111111, Razorpay test mode).
  // Confirm the host with Brite Apps.
  API_BASE_URL: 'https://test.thumps.app/',
  DEFAULT_TIMEOUT: 15000,
  ENABLE_CONSOLE_LOGS: true,
  IS_TEST_SERVER: true,
};

const production = {
  API_BASE_URL: 'https://thumps.app/',
  DEFAULT_TIMEOUT: 20000,
  ENABLE_CONSOLE_LOGS: false,
  IS_TEST_SERVER: false,
};

const environments = {development, production};

const currentEnv = __DEV__ ? 'development' : 'production';
const config = environments[currentEnv];

export default {
  ...config,
  ENVIRONMENT: currentEnv,
};

export const {API_BASE_URL, DEFAULT_TIMEOUT, ENABLE_CONSOLE_LOGS, IS_TEST_SERVER} =
  config;
export const ENVIRONMENT = currentEnv;
