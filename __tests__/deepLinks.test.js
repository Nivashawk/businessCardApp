import {parseDeepLink, LINK_TYPES} from '../src/navigation/deepLinks';

describe('parseDeepLink', () => {
  test('app business link from an NFC card tap', () => {
    expect(
      parseDeepLink('thumps://business/1345?partner_id=6574&event_id=&source=nfc_card'),
    ).toEqual({
      type: LINK_TYPES.BUSINESS,
      params: {business_id: '1345', shared_by: '6574', event_id: null, source: 'nfc_card'},
    });
  });

  test('public web card link', () => {
    const {type, params} = parseDeepLink(
      'https://thumps.app/business/view?business_id=1345&shared_by=6574&event_id=437&source=qr',
    );
    expect(type).toBe(LINK_TYPES.BUSINESS);
    expect(params).toMatchObject({business_id: '1345', shared_by: '6574', event_id: '437', source: 'qr'});
  });

  test('event deep link and public event page', () => {
    expect(parseDeepLink('thumps://event/437?token=4bkK3vlwBC_O')).toEqual({
      type: LINK_TYPES.EVENT,
      params: {event_id: 437, token: '4bkK3vlwBC_O'},
    });
    expect(parseDeepLink('https://thumps.app/e/4bkK3vlwBC_O').params.token).toBe('4bkK3vlwBC_O');
  });

  test('payment result with and without parameters', () => {
    expect(
      parseDeepLink('thumps://payment/result?order=S00042&order_id=42&status=paid'),
    ).toEqual({
      type: LINK_TYPES.PAYMENT_RESULT,
      params: {order: 'S00042', order_id: 42, status: 'paid'},
    });
    expect(parseDeepLink('thumps://payment/result').params.status).toBeNull();
  });

  test('profile and unknown links', () => {
    expect(parseDeepLink('thumps://profile').type).toBe(LINK_TYPES.PROFILE);
    expect(parseDeepLink('thumps://something').type).toBe(LINK_TYPES.UNKNOWN);
    expect(parseDeepLink('https://thumps.app/business/view').type).toBe(LINK_TYPES.UNKNOWN);
  });
});
