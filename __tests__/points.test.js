import {
  validateWithdrawal,
  withdrawalParams,
  withdrawBlocker,
  rewardLines,
} from '../src/screens/points/pointsLogic';

const W = {allowed: true, min_points: 1000, available_points: 1500, in_progress: null};

describe('withdrawBlocker', () => {
  test('allowed with enough cash points', () => {
    expect(withdrawBlocker({withdrawal: W})).toBeNull();
  });
  test('blocked cases', () => {
    expect(withdrawBlocker({withdrawal: {...W, in_progress: {id: 1}}})).toMatch(/in progress/);
    expect(withdrawBlocker({withdrawal: {...W, allowed: false}})).toMatch(/paid plan/);
    expect(withdrawBlocker({withdrawal: {...W, available_points: 500}})).toMatch(/from 1000/);
  });
});

describe('validateWithdrawal', () => {
  const bank = {
    points: '1000',
    method: 'bank',
    account_holder: 'A Kumar',
    account_number: '123456789012',
    ifsc: 'sbin0001234',
  };

  test('a good bank request', () => {
    expect(validateWithdrawal(bank, W)).toEqual({});
  });

  test('points limits', () => {
    expect(validateWithdrawal({...bank, points: '999'}, W).points).toMatch(/minimum/);
    expect(validateWithdrawal({...bank, points: '1501'}, W).points).toMatch(/up to 1500/);
    expect(validateWithdrawal({...bank, points: '10.5'}, W).points).toMatch(/number/);
  });

  test('bank fields', () => {
    expect(validateWithdrawal({...bank, account_number: '12345678'}, W).account_number).toBeTruthy();
    expect(validateWithdrawal({...bank, ifsc: 'SBIN1234567'}, W).ifsc).toBeTruthy();
    expect(validateWithdrawal({...bank, account_holder: ' '}, W).account_holder).toBeTruthy();
  });

  test('upi', () => {
    expect(validateWithdrawal({points: '1000', method: 'upi', upi_id: 'name@okbank'}, W)).toEqual({});
    expect(validateWithdrawal({points: '1000', method: 'upi', upi_id: 'name'}, W).upi_id).toBeTruthy();
  });

  test('sends only the chosen method', () => {
    expect(withdrawalParams({...bank, upi_id: 'x@y'})).toEqual({
      points: 1000,
      method: 'bank',
      account_holder: 'A Kumar',
      account_number: '123456789012',
      ifsc: 'SBIN0001234',
    });
  });
});

test('reward lines come from the server rules', () => {
  const lines = rewardLines({signup_referrer: 20, welcome: 10, paid_plan: 500});
  expect(lines).toHaveLength(3);
  expect(lines[0]).toMatch(/^20 points/);
});
