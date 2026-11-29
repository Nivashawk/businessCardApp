// Where a notification leads (`screen` + `record_id`, API_REFERENCE §2.13).
// Used by the notifications list and by push taps.
import {navigationRef, ACCOUNT, ACCOUNT_SCREENS} from './navigationRef';
import {NFC_SCREENS} from '../screens/nfc/nfcScreens';

const home = (screen, params) => ({
  name: 'MainTabs',
  params: {screen: 'Home', params: {screen, params, initial: false}},
});

const account = (screen, params) => ({name: ACCOUNT, params: {screen, params}});

/** @returns {{name: string, params: object}|null} */
export const notificationRoute = ({screen, recordId, kind}) => {
  switch (screen) {
    case 'points':
      return home('Referral');
    case 'withdrawals':
      return account(ACCOUNT_SCREENS.WITHDRAWALS);
    case 'plan':
      return account(ACCOUNT_SCREENS.PLANS);
    case 'cards':
      return recordId
        ? home(NFC_SCREENS.DETAIL, {cardId: recordId})
        : home(NFC_SCREENS.MY_CARDS);
    case 'events':
      return {
        name: 'MainTabs',
        params: {
          screen: 'Events',
          params: recordId
            ? {
                screen: 'EventDetail',
                // an invitation: the detail offers "Accept invitation"
                params: {eventId: recordId, invited: kind === 'event_invite'},
                initial: false,
              }
            : {screen: 'ListEvents'},
        },
      };
    case 'support':
      return recordId
        ? account(ACCOUNT_SCREENS.SUPPORT_TICKET, {ticketId: recordId})
        : account(ACCOUNT_SCREENS.SUPPORT);
    case 'profile':
      return {name: 'Profile', params: {screen: 'ProfileHome'}};
    default:
      return null;
  }
};

/** Navigates if the app tree is mounted; returns false otherwise. */
export const openNotificationTarget = target => {
  const route = notificationRoute(target);
  if (!route || !navigationRef.isReady()) {
    return false;
  }
  // right after login the login screens may still be mounted: wait for the app
  const names = navigationRef.getRootState()?.routeNames || [];
  if (!names.includes(route.name)) {
    return false;
  }
  navigationRef.navigate(route.name, route.params);
  return true;
};
