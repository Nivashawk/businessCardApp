// Rules for Thumps NFC cards (API_REFERENCE §2.11, flow §3.4).

export const CARD_STATES = {
  ordered: {label: 'Ordered', tone: 'neutral'},
  shipped: {label: 'Shipped', tone: 'warn'},
  delivered: {label: 'Delivered', tone: 'warn'},
  active: {label: 'Active', tone: 'good'},
  blocked: {label: 'Blocked', tone: 'bad'},
};

export const cardStateInfo = state =>
  CARD_STATES[state] || {label: state || 'Unknown', tone: 'neutral'};

export const DESIGN_LABELS = {
  plain: 'Plain card',
  printed: 'Printed card',
  custom: 'Custom design',
};

/** Plain cards are activated by the owner after delivery; printed/custom arrive active. */
export const needsActivation = card =>
  !!card && (card.state === 'shipped' || card.state === 'delivered');

export const TAP_STATUS = {
  ok: null,
  plan_inactive: {
    text: 'Taps don’t open your business while your account is on Free.',
    action: 'plans',
    actionTitle: 'See plans',
  },
  no_business: {
    text: 'Choose which business this card opens.',
    action: 'choose',
    actionTitle: 'Choose business',
  },
};

/** Warning to show for an active card whose taps don't work, or null. */
export const tapWarning = card =>
  card?.state === 'active' ? TAP_STATUS[card.tap_status] || null : null;

export const TAP_RESULT_LABELS = {
  ok: 'Opened your card',
  blocked: 'Card blocked',
  not_activated: 'Not activated yet',
  plan_inactive: 'Plan not active',
  no_business: 'No business chosen',
};

/**
 * Whether a scanned QR value or NFC text looks like a Thumps card:
 * its link (https://<host>/c/<token>) or its serial (TC000012).
 * The server accepts the link, the token or the serial as `code`.
 */
export const cardCodeFrom = value => {
  const text = String(value || '').trim();
  if (!text) {
    return null;
  }
  if (/^https?:\/\/[^/\s]+\/c\/[A-Za-z0-9_-]+/i.test(text)) {
    return text;
  }
  if (/^TC\d{4,}$/i.test(text)) {
    return text.toUpperCase();
  }
  return null;
};

/** Business ids after tapping one in the chooser. */
export const toggleBusiness = (selected, id, multi) => {
  if (!multi) {
    return [id];
  }
  return selected.includes(id) ? selected.filter(x => x !== id) : [...selected, id];
};

export const sameIds = (a, b) =>
  a.length === b.length && [...a].sort().join(',') === [...b].sort().join(',');
