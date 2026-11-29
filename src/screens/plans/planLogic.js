// Pure rules for what each plan card offers, given the user's subscription
// (API_REFERENCE §2.8). Kept apart from the screen so it can be unit tested.

export const PLAN_ACTIONS = {
  NONE: 'none', // current plan, nothing to do
  BUY: 'buy', // Free user picks a paid plan -> checkout
  UPGRADE: 'upgrade', // higher level -> checkout (prorated, immediate)
  RENEW: 'renew', // same paid plan -> checkout (starts after current period)
  DOWNGRADE: 'downgrade', // lower paid plan -> next-plan (at renewal)
  DO_NOT_RENEW: 'doNotRenew', // Free while on paid -> next-plan "free"
  UNDO_CHANGE: 'undoChange', // a change is chosen -> next-plan current code
  SCHEDULED: 'scheduled', // this plan is already chosen for the next period
};

export const FEATURE_LABELS = {
  event_files: 'Event files',
  card_media: 'Card media (logo, card images, promo video)',
  public_card: 'Public web card',
  remove_branding: 'No Thumps branding',
  analytics: 'Analytics',
  buy_nfc: 'Buy NFC cards',
  multi_business_nfc: 'One NFC card for several businesses',
  withdraw_points: 'Withdraw points',
};

export const LIMIT_LABELS = {
  business_cards: 'Business cards',
  active_events: 'Active events',
};

/** `0` means unlimited (§2.8). */
export const formatLimit = value =>
  !value ? 'Unlimited' : String(value);

export const isPaidSubscription = sub =>
  !!sub && sub.status !== 'free' && !!sub.plan && sub.plan.code !== 'free';

/**
 * @param {object} plan - item from /api/subscription/plans
 * @param {object} sub - data from /api/subscription/my
 * @returns {{action: string, label: string|null, note: string|null}}
 */
export const planOffer = (plan, sub) => {
  const currentCode = sub?.plan?.code || 'free';
  const currentLevel = sub?.plan?.level ?? 0;
  const paid = isPaidSubscription(sub);
  const nextPlan = sub?.next_plan || null; // null = same plan
  const isCurrent = plan.code === currentCode;

  if (plan.is_free) {
    if (!paid) {
      return {action: PLAN_ACTIONS.NONE, label: null, note: 'Your current plan'};
    }
    if (nextPlan === 'free') {
      return {
        action: PLAN_ACTIONS.SCHEDULED,
        label: null,
        note: 'Your account moves to Free after the paid period.',
      };
    }
    return {action: PLAN_ACTIONS.DO_NOT_RENEW, label: "Don't renew", note: null};
  }

  if (isCurrent && paid) {
    if (nextPlan && nextPlan !== currentCode) {
      return {
        action: PLAN_ACTIONS.UNDO_CHANGE,
        label: `Keep ${plan.name}`,
        note: 'A change is chosen for your next period.',
      };
    }
    return {action: PLAN_ACTIONS.RENEW, label: 'Renew', note: 'Your current plan'};
  }

  if (!paid) {
    return {action: PLAN_ACTIONS.BUY, label: `Choose ${plan.name}`, note: null};
  }

  if (plan.level > currentLevel) {
    return {action: PLAN_ACTIONS.UPGRADE, label: `Upgrade to ${plan.name}`, note: null};
  }

  if (nextPlan === plan.code) {
    return {
      action: PLAN_ACTIONS.SCHEDULED,
      label: null,
      note: 'Chosen for your next period.',
    };
  }
  return {
    action: PLAN_ACTIONS.DOWNGRADE,
    label: `Switch to ${plan.name} at renewal`,
    note: null,
  };
};

export const QUOTE_ACTION_TEXT = {
  new: 'Your plan starts today and runs for 12 months.',
  renew: 'Your next period starts right after the current one ends.',
  upgrade:
    'You pay only for the days left in your current period. The new plan applies at once and keeps the same end date.',
};

export const statusInfo = sub => {
  switch (sub?.status) {
    case 'active':
      return {label: 'Active', tone: 'good'};
    case 'grace':
      return {label: 'Ended – grace period', tone: 'warn'};
    default:
      return {label: 'Free', tone: 'neutral'};
  }
};

const PAYMENT_OUTCOMES = ['paid', 'pending', 'failed', 'cancelled'];

/** The order's own status wins over the link's status. */
export const resolveOutcome = (linkStatus, order) => {
  if (order?.payment_status === 'paid') {
    return 'paid';
  }
  if (order?.payment_status === 'pending') {
    return 'pending';
  }
  if (order && linkStatus === 'paid') {
    // link says paid but the order isn't yet: treat as processing
    return 'pending';
  }
  return PAYMENT_OUTCOMES.includes(linkStatus) ? linkStatus : order ? 'failed' : 'cancelled';
};
