// Points and withdrawal rules (API_REFERENCE §2.7, §2.10). The server checks
// everything again; these checks only give faster, clearer feedback.

export const REASON_LABELS = {
  welcome: 'Welcome bonus',
  signup_referrer: 'Friend signed up',
  first_business: "Friend's first business card",
  profile_complete: 'Business card completed',
  paid_plan: 'Friend bought a paid plan',
  redeemed: 'Used at checkout',
  withdrawal: 'Withdrawn',
  reversal: 'Reversed',
  adjustment: 'Adjustment',
};

/** What each reward is for, built from `rules` (never hard-coded numbers). */
export const rewardLines = rules => {
  if (!rules) {
    return [];
  }
  const lines = [];
  if (rules.signup_referrer) {
    lines.push(`${rules.signup_referrer} points when a friend signs up with your code`);
  }
  if (rules.welcome) {
    lines.push(`Your friend gets ${rules.welcome} welcome points`);
  }
  if (rules.first_business) {
    lines.push(`${rules.first_business} points when your friend creates their first business card`);
  }
  if (rules.paid_plan) {
    lines.push(
      `${rules.paid_plan} cash points when your friend buys their first paid plan (after the 7-day refund window)`,
    );
  }
  if (rules.profile_complete) {
    lines.push(`${rules.profile_complete} points for each business card you complete`);
  }
  return lines;
};

export const WITHDRAWAL_STATES = {
  requested: {label: 'Requested', tone: 'warn', text: 'Finance will review your request.'},
  approved: {label: 'Approved', tone: 'warn', text: 'Approved. The payout is on its way.'},
  paid: {label: 'Paid', tone: 'good', text: 'The money has been sent.'},
  rejected: {label: 'Rejected', tone: 'bad', text: 'The points were given back.'},
};

export const withdrawalStateInfo = state =>
  WITHDRAWAL_STATES[state] || {label: state || 'Unknown', tone: 'neutral', text: ''};

/**
 * Why the user can't start a withdrawal, or null if they can.
 * @param {object} points - data from /api/points
 */
export const withdrawBlocker = points => {
  const w = points?.withdrawal;
  if (!w) {
    return 'Withdrawals are not available right now.';
  }
  if (w.in_progress) {
    return 'You already have a withdrawal in progress.';
  }
  if (!w.allowed) {
    return 'Cash withdrawal needs an active paid plan.';
  }
  if ((w.available_points || 0) < (w.min_points || 0)) {
    return `You can withdraw from ${w.min_points} cash points. Cash points come from friends' paid plans.`;
  }
  return null;
};

export const IFSC_RE = /^[A-Z]{4}0[A-Z0-9]{6}$/;
export const UPI_RE = /^[a-zA-Z0-9.\-_]{2,256}@[a-zA-Z][a-zA-Z0-9]{1,64}$/;

/**
 * @param {object} form - {points, method, account_holder, account_number, ifsc, upi_id}
 * @param {object} withdrawal - `withdrawal` from /api/points
 * @returns {object} field -> message; empty when valid
 */
export const validateWithdrawal = (form, withdrawal) => {
  const errors = {};
  const min = withdrawal?.min_points || 0;
  const max = withdrawal?.available_points || 0;
  const points = Number(form.points);

  if (!/^\d+$/.test(String(form.points || '').trim())) {
    errors.points = 'Enter the number of points.';
  } else if (points < min) {
    errors.points = `The minimum withdrawal is ${min} points.`;
  } else if (points > max) {
    errors.points = `You can withdraw up to ${max} points.`;
  }

  if (form.method === 'bank') {
    if (!String(form.account_holder || '').trim()) {
      errors.account_holder = 'Enter the account holder name.';
    }
    if (!/^\d{9,18}$/.test(String(form.account_number || '').trim())) {
      errors.account_number = 'The account number must have 9 to 18 digits.';
    }
    if (!IFSC_RE.test(String(form.ifsc || '').trim().toUpperCase())) {
      errors.ifsc = 'Enter a valid IFSC code (for example SBIN0001234).';
    }
  } else if (form.method === 'upi') {
    if (!UPI_RE.test(String(form.upi_id || '').trim())) {
      errors.upi_id = 'Enter a valid UPI ID (for example name@okbank).';
    }
  } else {
    errors.method = 'Choose bank or UPI.';
  }
  return errors;
};

/** Only the fields the chosen method needs are sent. */
export const withdrawalParams = form => {
  const params = {points: Number(form.points), method: form.method};
  if (form.method === 'bank') {
    params.account_holder = form.account_holder.trim();
    params.account_number = form.account_number.trim();
    params.ifsc = form.ifsc.trim().toUpperCase();
  } else {
    params.upi_id = form.upi_id.trim();
  }
  return params;
};
