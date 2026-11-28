// Turns the many reply shapes of the backend into one shape.
//
// Version 2 routes: {status: "success"|"error", message, data, error_code?}
// Version 1 routes keep their legacy shapes (API_REFERENCE §1.5):
//   status: "success" | "Success" | "ok" | "info" | true | "error" | false
//   success instead of status, both keys, or no status key at all.
// Rule: failed when status is "error" or false, or success is false.

const NO_BUSINESS_MESSAGE = 'No business profiles found for this partner';

export const isFailure = result => {
  if (!result || typeof result !== 'object') {
    return true;
  }
  if (result.status === 'error' || result.status === false) {
    return true;
  }
  if (result.success === false) {
    return true;
  }
  return false;
};

/**
 * @param {object} result - the JSON-RPC `result` object
 * @returns {{ok: boolean, data: any, message: string, errorCode: string|null, raw: object}}
 */
export const normalizeResult = result => {
  const raw = result ?? {};

  // /api/business/list answers success:false when the user simply has no cards.
  if (raw.success === false && raw.message === NO_BUSINESS_MESSAGE) {
    return {ok: true, data: [], message: '', errorCode: null, raw};
  }

  const ok = !isFailure(raw);

  // Some legacy routes name their list differently.
  let data = raw.data;
  if (data === undefined) {
    if (raw.events !== undefined) {
      data = raw.events;
    } else if (raw.plans !== undefined) {
      data = raw.plans;
    }
  }

  return {
    ok,
    data,
    // Never show `error` (it may carry the Python exception text, §4.1-3).
    message: typeof raw.message === 'string' ? raw.message : '',
    errorCode: raw.error_code || null,
    raw,
  };
};

export class ApiError extends Error {
  constructor(message, {errorCode = null, raw = null} = {}) {
    super(message || 'Something went wrong. Please try again.');
    this.name = 'ApiError';
    this.errorCode = errorCode;
    this.raw = raw;
  }
}
