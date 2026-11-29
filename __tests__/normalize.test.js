import {normalizeResult} from '../src/api/normalize';

// Reply shapes recorded in API_REFERENCE §1.5 / Part 2.
describe('normalizeResult', () => {
  test.each([
    ['V2 success', {status: 'success', message: '', data: {a: 1}}, true],
    ['V2 error', {status: 'error', message: 'Ticket not found.', data: {}, error_code: 'not_found'}, false],
    ['business create "Success"', {status: 'Success', data: {id: 1}}, true],
    ['events create true', {status: true, data: {event_id: 1}}, true],
    ['legacy false', {status: false, message: 'Missing'}, false],
    ['nfc-url ok', {status: 'ok', nfc_url: 'x'}, true],
    ['reactivate info', {status: 'info', message: 'x'}, true],
    ['business get success key', {success: 'success', data: {}}, true],
    ['success false', {success: false, message: 'Business not found'}, false],
    ['business list without status', {data: []}, true],
    ['token error', {status: 'error', success: false, error_code: 'token_expired'}, false],
  ])('%s', (_name, result, ok) => {
    expect(normalizeResult(result).ok).toBe(ok);
  });

  test('business list "no business" is an empty list', () => {
    const n = normalizeResult({success: false, message: 'No business profiles found for this partner'});
    expect(n).toMatchObject({ok: true, data: []});
  });

  test('legacy list keys and error codes', () => {
    expect(normalizeResult({status: 'success', events: [1]}).data).toEqual([1]);
    expect(normalizeResult({status: 'success', plans: [2]}).data).toEqual([2]);
    expect(normalizeResult({status: false, error_code: 'plan_limit'}).errorCode).toBe('plan_limit');
  });

  test('never exposes the python exception text', () => {
    expect(normalizeResult({status: false, message: 'Failed', error: 'Traceback'}).message).toBe('Failed');
  });
});
