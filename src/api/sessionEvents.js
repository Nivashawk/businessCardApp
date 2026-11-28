// Tiny event bus so the API layer can tell the app that the login ended
// (refresh failed, token revoked) or that a plan refusal needs an upgrade prompt,
// without importing the Redux store or navigation (avoids import cycles).

const listeners = {};

export const SESSION_EVENTS = {
  SESSION_ENDED: 'sessionEnded',
  TOKENS_UPDATED: 'tokensUpdated',
  PLAN_REFUSED: 'planRefused',
};

export const on = (event, handler) => {
  (listeners[event] = listeners[event] || new Set()).add(handler);
  return () => listeners[event].delete(handler);
};

export const emit = (event, payload) => {
  (listeners[event] || []).forEach(handler => {
    try {
      handler(payload);
    } catch (e) {
      // a listener must never break the API call
    }
  });
};
