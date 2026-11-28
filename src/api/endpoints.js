// All backend routes (Thumps Version 2, API_REFERENCE Appendix A).
// Every route is POST JSON-RPC. Paths are relative to API_BASE_URL.

export const AUTH_MODE = {
  PUBLIC: 'public', // no Authorization header
  USER: 'user', // Bearer token (legacy partner_id fallback on the server)
  TOKEN: 'token', // Bearer token always required
};

export const ENDPOINTS = {
  // 2.1 Account and login
  SEND_OTP: 'api/send_otp',
  USER_VERIFY: 'api/user/verify',
  USER_REGISTER: 'api/user/register',
  AUTH_REFRESH: 'api/auth/refresh',
  LOGOUT: 'api/logout',
  ACCOUNT_DEACTIVATE: 'api/account/deactivate',
  ACCOUNT_REACTIVATE: 'api/account/reactivate',
  ACCOUNT_DELETE: 'api/account/delete',

  // 2.2 Profile
  PROFILE_MOBILE_VERIFY: 'api/profile/mobile/verify',
  PROFILE_COMPLETION: 'api/profile/completion',
  PROFILE_PHOTO: 'api/profile/photo',

  // 2.3 Home
  HOME: 'api/home',

  // 2.4 Businesses
  BUSINESS_CREATE: 'api/business/create',
  BUSINESS_UPDATE: id => `api/business/update/${id}`,
  BUSINESS_GET: id => `api/business/${id}`,
  BUSINESS_LIST: 'api/business/list',
  BUSINESS_DELETE: id => `api/business/delete/${id}`,
  BUSINESS_NFC_URL: 'api/business/nfc-url',

  // 2.5 Events
  EVENT_CREATE: 'api/events/create',
  EVENT_GET: id => `api/events/${id}`,
  EVENT_UPDATE: id => `api/events/update/${id}`,
  EVENT_DELETE: id => `api/events/delete/${id}`,
  EVENT_LIST: 'api/events/list',
  EVENT_FILES_ADD: id => `api/events/${id}/files/add`,
  EVENT_FILES_REMOVE: id => `api/events/${id}/files/remove`,
  EVENT_FILE: (id, fileId) => `api/events/${id}/files/${fileId}`,
  EVENT_SHARE: id => `api/events/${id}/share`,
  EVENT_INVITE: id => `api/events/${id}/invite`,
  EVENT_JOIN: 'api/events/join',
  EVENT_LEAVE: id => `api/events/${id}/leave`,
  EVENT_ATTENDEES: id => `api/events/${id}/attendees`,
  EVENT_PEOPLE: id => `api/events/${id}/people`,
  EVENT_STATS: id => `api/events/${id}/stats`,

  // 2.6 Sharing
  SHARE_PREVIEW: 'api/business/share-preview',
  SHARE_LOG: 'api/share/log',
  SHARE_SENT: 'api/share/sent',
  SHARE_RECEIVED: 'api/share/received',
  RECEIVED_BUSINESS: logId => `api/get/received/business/${logId}`,
  SHARED_BUSINESS: logId => `api/get/shared/business/${logId}`,
  SCAN_STATS: 'api/share/scan_stats',

  // 2.7 Referrals and points
  MY_REFERRALS: 'api/my-referrals',
  REFERRAL_INVITE: 'api/referral/invite',
  POINTS: 'api/points',
  POINTS_HISTORY: 'api/points/history',

  // 2.8 Plans
  PLANS: 'api/subscription/plans',
  SUBSCRIPTION_MY: 'api/subscription/my',
  SUBSCRIPTION_QUOTE: 'api/subscription/quote',
  SUBSCRIPTION_SUBSCRIBE: 'api/subscription/subscribe',
  SUBSCRIPTION_NEXT_PLAN: 'api/subscription/next-plan',

  // 2.9 Checkout, orders, invoices
  SHOP_PRODUCTS: 'api/shop/products',
  WEB_LOGIN_LINK: 'api/web/login-link',
  ORDERS: 'api/orders',
  ORDER_GET: id => `api/orders/${id}`,
  INVOICES: 'api/invoices',
  INVOICE_PDF: id => `api/invoices/${id}/pdf`,

  // 2.10 Withdrawals
  POINTS_WITHDRAW: 'api/points/withdraw',
  POINTS_WITHDRAWALS: 'api/points/withdrawals',

  // 2.11 NFC cards
  NFC_CARDS: 'api/nfc/cards',
  NFC_ACTIVATE: 'api/nfc/cards/activate',
  NFC_BUSINESSES: id => `api/nfc/cards/${id}/businesses`,
  NFC_BLOCK: id => `api/nfc/cards/${id}/block`,
  NFC_TAPS: id => `api/nfc/cards/${id}/taps`,

  // 2.13 Notifications
  NOTIFICATIONS: 'api/notifications',
  NOTIFICATIONS_READ: 'api/notifications/read',
  PUSH_TOKEN: 'api/devices/push-token',

  // 2.14 Support
  SUPPORT_TOPICS: 'api/support/topics',
  SUPPORT_TICKETS: 'api/support/tickets',
  SUPPORT_TICKET_CREATE: 'api/support/ticket/create',
  SUPPORT_TICKET: 'api/support/ticket',
  SUPPORT_TICKET_REPLY: 'api/support/ticket/reply',
  SUPPORT_TICKET_SOLVE: 'api/support/ticket/solve',
  SUPPORT_TICKET_REOPEN: 'api/support/ticket/reopen',
  SUPPORT_ATTACHMENT: 'api/support/attachment',

  // 2.15 Reference data
  COUNTRIES: 'api/countries',
  STATES: 'api/states',
  INDUSTRIES: 'api/industries',
};

// Routes that never take a login token (the header is ignored or not wanted).
export const PUBLIC_ENDPOINTS = new Set([
  ENDPOINTS.SEND_OTP,
  ENDPOINTS.USER_VERIFY,
  ENDPOINTS.USER_REGISTER,
  ENDPOINTS.AUTH_REFRESH,
  ENDPOINTS.ACCOUNT_DEACTIVATE,
  ENDPOINTS.ACCOUNT_REACTIVATE,
  ENDPOINTS.ACCOUNT_DELETE,
  ENDPOINTS.PLANS,
  ENDPOINTS.SHOP_PRODUCTS,
  ENDPOINTS.COUNTRIES,
  ENDPOINTS.STATES,
  ENDPOINTS.INDUSTRIES,
]);

// Login error codes shared by every User / Token route (API_REFERENCE §1.6).
export const TOKEN_ERRORS = {
  EXPIRED: 'token_expired',
  INVALID: 'token_invalid',
  REQUIRED: 'token_required',
  PARTNER_MISMATCH: 'partner_mismatch',
};

export const PLAN_ERRORS = new Set(['plan_limit', 'plan_feature']);
