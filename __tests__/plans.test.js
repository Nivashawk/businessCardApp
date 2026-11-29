import {
  planOffer,
  PLAN_ACTIONS,
  resolveOutcome,
  formatLimit,
} from '../src/screens/plans/planLogic';
import {formatMoney, formatDate} from '../src/utils/format';
import {orderSummary, invoiceStateInfo} from '../src/screens/orders/orderLabels';

const FREE = {code: 'free', name: 'Free', level: 0, is_free: true};
const STANDARD = {code: 'standard', name: 'Standard', level: 10, is_free: false};
const PREMIUM = {code: 'premium', name: 'Premium', level: 20, is_free: false};

const freeSub = {status: 'free', plan: {code: 'free', name: 'Free', level: 0}, next_plan: null};
const standardSub = {
  status: 'active',
  plan: {code: 'standard', name: 'Standard', level: 10},
  end_date: '2027-11-26',
  next_plan: null,
};

describe('planOffer', () => {
  test('a Free user can buy any paid plan', () => {
    expect(planOffer(FREE, freeSub).action).toBe(PLAN_ACTIONS.NONE);
    expect(planOffer(STANDARD, freeSub).action).toBe(PLAN_ACTIONS.BUY);
    expect(planOffer(PREMIUM, freeSub).action).toBe(PLAN_ACTIONS.BUY);
  });

  test('a paid user can renew, upgrade or stop renewing', () => {
    expect(planOffer(STANDARD, standardSub).action).toBe(PLAN_ACTIONS.RENEW);
    expect(planOffer(PREMIUM, standardSub).action).toBe(PLAN_ACTIONS.UPGRADE);
    expect(planOffer(FREE, standardSub).action).toBe(PLAN_ACTIONS.DO_NOT_RENEW);
  });

  test('a Premium user downgrades at renewal', () => {
    const premiumSub = {...standardSub, plan: {code: 'premium', name: 'Premium', level: 20}};
    expect(planOffer(STANDARD, premiumSub).action).toBe(PLAN_ACTIONS.DOWNGRADE);
  });

  test('a chosen change can be undone', () => {
    const notRenewing = {...standardSub, next_plan: 'free'};
    expect(planOffer(FREE, notRenewing).action).toBe(PLAN_ACTIONS.SCHEDULED);
    expect(planOffer(STANDARD, notRenewing).action).toBe(PLAN_ACTIONS.UNDO_CHANGE);

    const premiumToStandard = {
      ...standardSub,
      plan: {code: 'premium', name: 'Premium', level: 20},
      next_plan: 'standard',
    };
    expect(planOffer(STANDARD, premiumToStandard).action).toBe(PLAN_ACTIONS.SCHEDULED);
    expect(planOffer(PREMIUM, premiumToStandard).action).toBe(PLAN_ACTIONS.UNDO_CHANGE);
  });

  test('a plan in grace can still be renewed', () => {
    const grace = {...standardSub, status: 'grace'};
    expect(planOffer(STANDARD, grace).action).toBe(PLAN_ACTIONS.RENEW);
  });

  test('0 limit means unlimited', () => {
    expect(formatLimit(0)).toBe('Unlimited');
    expect(formatLimit(3)).toBe('3');
  });
});

describe('resolveOutcome', () => {
  test('the order status wins over the link', () => {
    expect(resolveOutcome('failed', {payment_status: 'paid'})).toBe('paid');
    expect(resolveOutcome('paid', {payment_status: 'pending'})).toBe('pending');
    expect(resolveOutcome('paid', {payment_status: 'not_paid'})).toBe('pending');
  });

  test('without an order the link status is used', () => {
    expect(resolveOutcome('cancelled', undefined)).toBe('cancelled');
    expect(resolveOutcome(null, undefined)).toBe('cancelled');
    expect(resolveOutcome('weird', undefined)).toBe('cancelled');
  });
});

describe('format', () => {
  test('money', () => {
    expect(formatMoney(588.82)).toBe('₹588.82');
    expect(formatMoney(499)).toBe('₹499');
    expect(formatMoney(123456.5)).toBe('₹1,23,456.50');
    expect(formatMoney(-50)).toBe('−₹50');
    expect(formatMoney(undefined)).toBe('');
  });

  test('dates', () => {
    expect(formatDate('2026-11-27')).toBe('27 Nov 2026');
    expect(formatDate('2026-01-05 12:02:26')).toBe('5 Jan 2026');
    expect(formatDate(null)).toBe('');
  });
});

describe('order labels', () => {
  test('summary skips discount lines', () => {
    const order = {
      lines: [
        {kind: 'plan', name: 'Thumps Standard plan. Price per billing period, plus 18% GST.'},
        {kind: '', name: 'Points discount'},
      ],
    };
    expect(orderSummary(order)).toBe('Thumps Standard plan');
  });

  test('credit notes are labelled', () => {
    expect(invoiceStateInfo({type: 'credit_note'}).label).toBe('Credit note');
    expect(invoiceStateInfo({type: 'invoice', payment_state: 'paid'}).label).toBe('Paid');
  });
});
