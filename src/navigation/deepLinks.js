// Parses every link the server sends to the app (API_REFERENCE Appendix B).
//
//   thumps://business/<id>?partner_id=<sharer>&event_id=<id>&source=<source>
//   https://<host>/business/view?business_id=&shared_by=&event_id=&source=
//   thumps://event/<id>?token=<token>
//   thumps://payment/result?order=<name>&order_id=<id>&status=<status>
//   thumps://profile

export const LINK_TYPES = {
  BUSINESS: 'business',
  EVENT: 'event',
  PAYMENT_RESULT: 'paymentResult',
  PROFILE: 'profile',
  UNKNOWN: 'unknown',
};

export const parseQuery = queryString => {
  const params = {};
  (queryString || '').split('&').forEach(pair => {
    if (!pair) {
      return;
    }
    const [rawKey, ...rest] = pair.split('=');
    const key = decodeURIComponent(rawKey || '');
    const value = decodeURIComponent((rest.join('=') || '').replace(/\+/g, ' '));
    // empty values stay out (the server may send event_id= with nothing)
    if (key && value !== '') {
      params[key] = value;
    }
  });
  return params;
};

const splitUrl = url => {
  const [beforeHash] = String(url || '').split('#');
  const qIndex = beforeHash.indexOf('?');
  const base = qIndex === -1 ? beforeHash : beforeHash.slice(0, qIndex);
  const query = qIndex === -1 ? '' : beforeHash.slice(qIndex + 1);

  // thumps://business/12 -> "business/12"; https://host/business/view -> "business/view"
  let path = base;
  if (path.startsWith('thumps://')) {
    path = path.slice('thumps://'.length);
  } else {
    path = path.replace(/^[a-z]+:\/\/[^/]+/i, '');
  }
  path = path.replace(/^\/+|\/+$/g, '');
  return {path, params: parseQuery(query)};
};

/**
 * @returns {{type: string, params: object}}
 */
export const parseDeepLink = url => {
  const {path, params} = splitUrl(url);
  const segments = path.split('/').filter(Boolean);

  // web card link: /business/view?business_id=...
  if (segments[0] === 'business' && segments[1] === 'view') {
    if (!params.business_id) {
      return {type: LINK_TYPES.UNKNOWN, params};
    }
    return {
      type: LINK_TYPES.BUSINESS,
      params: {
        business_id: params.business_id,
        shared_by: params.shared_by || null,
        event_id: params.event_id || null,
        source: params.source || 'web',
        type: params.type,
      },
    };
  }

  // app link: thumps://business/<id>?partner_id=...
  if (segments[0] === 'business' && /^\d+$/.test(segments[1] || '')) {
    return {
      type: LINK_TYPES.BUSINESS,
      params: {
        business_id: segments[1],
        shared_by: params.partner_id || null,
        event_id: params.event_id || null,
        source: params.source || 'link',
      },
    };
  }

  if (segments[0] === 'event' && /^\d+$/.test(segments[1] || '')) {
    return {
      type: LINK_TYPES.EVENT,
      params: {event_id: Number(segments[1]), token: params.token || null},
    };
  }

  // public event page /e/<token> opened as a link
  if (segments[0] === 'e' && segments[1]) {
    return {type: LINK_TYPES.EVENT, params: {event_id: null, token: segments[1]}};
  }

  if (segments[0] === 'payment' && segments[1] === 'result') {
    return {
      type: LINK_TYPES.PAYMENT_RESULT,
      params: {
        order: params.order || null,
        order_id: params.order_id ? Number(params.order_id) : null,
        status: params.status || null,
      },
    };
  }

  if (segments[0] === 'profile') {
    return {type: LINK_TYPES.PROFILE, params};
  }

  return {type: LINK_TYPES.UNKNOWN, params};
};
