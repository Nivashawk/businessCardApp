import {
  toE164,
  isValidLocalNumber,
  splitMobile,
  phoneAuthErrorMessage,
} from '../src/services/phoneAuth';
import {checkPhoto, base64Bytes, MAX_PHOTO_BYTES} from '../src/screens/profile/photo';

jest.mock('../src/config/env', () => ({IS_TEST_SERVER: true}));

describe('phone numbers', () => {
  test('builds E.164', () => {
    expect(toE164('+91', '98765 43210')).toBe('+919876543210');
    expect(toE164('44', '7700 900123')).toBe('+447700900123');
    expect(toE164('+91', '')).toBe('');
  });

  test('validates local numbers', () => {
    expect(isValidLocalNumber('+91', '9876543210')).toBe(true);
    expect(isValidLocalNumber('+91', '1234567890')).toBe(false);
    expect(isValidLocalNumber('+91', '98765')).toBe(false);
    expect(isValidLocalNumber('+44', '7700900123')).toBe(true);
    expect(isValidLocalNumber('+44', '123')).toBe(false);
  });

  test('splits stored numbers', () => {
    expect(splitMobile('+919505534310')).toEqual({dialCode: '+91', number: '9505534310'});
    expect(splitMobile('+91 98765 43210')).toEqual({dialCode: '+91', number: '9876543210'});
    expect(splitMobile('9505534301')).toEqual({dialCode: '+91', number: '9505534301'});
    expect(splitMobile('+447700900123')).toEqual({dialCode: '+91', number: ''});
    expect(splitMobile(null)).toEqual({dialCode: '+91', number: ''});
  });

  test('maps SDK errors to messages', () => {
    expect(phoneAuthErrorMessage({code: 'auth/invalid-verification-code'})).toMatch(/not right/);
    expect(phoneAuthErrorMessage({code: 'something'})).toMatch(/try again/);
  });
});

describe('profile photo', () => {
  test('decoded size from base64', () => {
    expect(base64Bytes('QUJD')).toBe(3);
    expect(base64Bytes('QUI=')).toBe(2);
  });

  test('checks type and size', () => {
    expect(checkPhoto(null)).toMatch(/choose/);
    expect(checkPhoto({data: 'QUJD', mime: 'image/gif'})).toMatch(/JPEG/);
    expect(checkPhoto({data: 'QUJD', mime: 'image/jpeg'})).toBeNull();
    const big = 'A'.repeat(Math.ceil((MAX_PHOTO_BYTES + 10) / 3) * 4);
    expect(checkPhoto({data: big, mime: 'image/jpeg'})).toMatch(/5 MB/);
  });
});
