import {
  cardCodeFrom,
  needsActivation,
  tapWarning,
  toggleBusiness,
  sameIds,
} from '../src/screens/nfc/nfcLogic';

describe('cardCodeFrom', () => {
  test('accepts the card link and the serial', () => {
    expect(cardCodeFrom('https://thumps.app/c/PBkB9LncD_p9')).toBe('https://thumps.app/c/PBkB9LncD_p9');
    expect(cardCodeFrom(' tc000012 ')).toBe('TC000012');
  });
  test('rejects other codes', () => {
    expect(cardCodeFrom('https://thumps.app/business/view?business_id=1')).toBeNull();
    expect(cardCodeFrom('hello')).toBeNull();
    expect(cardCodeFrom('')).toBeNull();
  });
});

test('only shipped or delivered cards need activation', () => {
  expect(needsActivation({state: 'shipped'})).toBe(true);
  expect(needsActivation({state: 'delivered'})).toBe(true);
  expect(needsActivation({state: 'active'})).toBe(false);
  expect(needsActivation({state: 'blocked'})).toBe(false);
});

test('tap warnings only for active cards that do not work', () => {
  expect(tapWarning({state: 'active', tap_status: 'ok'})).toBeNull();
  expect(tapWarning({state: 'active', tap_status: 'plan_inactive'}).action).toBe('plans');
  expect(tapWarning({state: 'active', tap_status: 'no_business'}).action).toBe('choose');
  expect(tapWarning({state: 'blocked', tap_status: null})).toBeNull();
});

test('business choice: single replaces, multi toggles', () => {
  expect(toggleBusiness([1], 2, false)).toEqual([2]);
  expect(toggleBusiness([1], 2, true)).toEqual([1, 2]);
  expect(toggleBusiness([1, 2], 1, true)).toEqual([2]);
  expect(sameIds([2, 1], [1, 2])).toBe(true);
  expect(sameIds([1], [1, 2])).toBe(false);
});
