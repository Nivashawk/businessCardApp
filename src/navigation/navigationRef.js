// Lets code outside the screens (deep links, the upgrade prompt) navigate.
import {createNavigationContainerRef} from '@react-navigation/native';

export const navigationRef = createNavigationContainerRef();

export const navigate = (name, params) => {
  if (navigationRef.isReady()) {
    navigationRef.navigate(name, params);
    return true;
  }
  return false;
};

// Screens of the Account stack (plans, payment result, orders).
export const ACCOUNT = 'Account';
export const ACCOUNT_SCREENS = {
  PLANS: 'Plans',
  PLAN_CHECKOUT: 'PlanCheckout',
  PAYMENT_RESULT: 'PaymentResult',
  ORDERS: 'Orders',
  ORDER_DETAIL: 'OrderDetail',
  POINTS_HISTORY: 'PointsHistory',
  WITHDRAW: 'Withdraw',
  WITHDRAWALS: 'Withdrawals',
  NOTIFICATIONS: 'Notifications',
  SUPPORT: 'Support',
  SUPPORT_NEW: 'SupportNew',
  SUPPORT_TICKET: 'SupportTicket',
};

export const navigateToAccount = (screen, params) =>
  navigate(ACCOUNT, {screen, params});
