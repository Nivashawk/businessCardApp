// Plans, checkout, payment result, orders and invoices (Milestone 1),
// points history and withdrawals (Milestone 3).
import React from 'react';
import {createNativeStackNavigator} from '@react-navigation/native-stack';

import CustomHeader from '../components/customHeader';
import PlansScreen from '../screens/plans/PlansScreen';
import PlanCheckoutScreen from '../screens/plans/PlanCheckoutScreen';
import PaymentResultScreen from '../screens/plans/PaymentResultScreen';
import OrdersScreen from '../screens/orders/OrdersScreen';
import OrderDetailScreen from '../screens/orders/OrderDetailScreen';
import PointsHistoryScreen from '../screens/points/PointsHistoryScreen';
import WithdrawScreen from '../screens/points/WithdrawScreen';
import WithdrawalsScreen from '../screens/points/WithdrawalsScreen';
import NotificationsScreen from '../screens/notifications/NotificationsScreen';
import SupportScreen from '../screens/support/SupportScreen';
import NewTicketScreen from '../screens/support/NewTicketScreen';
import TicketScreen from '../screens/support/TicketScreen';
import {ACCOUNT_SCREENS} from './navigationRef';

const Stack = createNativeStackNavigator();

// CustomHeader reads its title from route.params.title.
const screen = (name, component, title) => (
  <Stack.Screen
    key={name}
    name={name}
    component={component}
    initialParams={{title}}
    options={{header: () => <CustomHeader />}}
  />
);

export default function AccountStack() {
  return (
    <Stack.Navigator initialRouteName={ACCOUNT_SCREENS.PLANS}>
      {screen(ACCOUNT_SCREENS.PLANS, PlansScreen, 'My plan')}
      {screen(ACCOUNT_SCREENS.PLAN_CHECKOUT, PlanCheckoutScreen, 'Checkout')}
      {screen(ACCOUNT_SCREENS.PAYMENT_RESULT, PaymentResultScreen, 'Payment')}
      {screen(ACCOUNT_SCREENS.ORDERS, OrdersScreen, 'Orders & invoices')}
      {screen(ACCOUNT_SCREENS.ORDER_DETAIL, OrderDetailScreen, 'Order')}
      {screen(ACCOUNT_SCREENS.POINTS_HISTORY, PointsHistoryScreen, 'Points history')}
      {screen(ACCOUNT_SCREENS.WITHDRAW, WithdrawScreen, 'Withdraw points')}
      {screen(ACCOUNT_SCREENS.WITHDRAWALS, WithdrawalsScreen, 'My withdrawals')}
      {screen(ACCOUNT_SCREENS.NOTIFICATIONS, NotificationsScreen, 'Notifications')}
      {screen(ACCOUNT_SCREENS.SUPPORT, SupportScreen, 'Help & support')}
      {screen(ACCOUNT_SCREENS.SUPPORT_NEW, NewTicketScreen, 'Raise a ticket')}
      {screen(ACCOUNT_SCREENS.SUPPORT_TICKET, TicketScreen, 'Ticket')}
    </Stack.Navigator>
  );
}
