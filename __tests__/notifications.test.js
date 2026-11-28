import {pushTarget} from '../src/services/push';
import {notificationRoute} from '../src/navigation/notificationRoutes';

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
jest.mock('@react-navigation/native', () => ({
  createNavigationContainerRef: () => ({isReady: () => false}),
}));

test('push data strings become numbers', () => {
  expect(
    pushTarget({data: {screen: 'cards', record_id: '12', notification_id: '4248', kind: 'card_shipped'}}),
  ).toEqual({screen: 'cards', recordId: 12, notificationId: 4248, kind: 'card_shipped'});
  expect(pushTarget({data: {}})).toEqual({screen: null, recordId: null, notificationId: null, kind: null});
  expect(pushTarget(null).screen).toBeNull();
});

describe('notificationRoute', () => {
  test('each screen has a destination', () => {
    expect(notificationRoute({screen: 'plan'})).toEqual({
      name: 'Account',
      params: {screen: 'Plans', params: undefined},
    });
    expect(notificationRoute({screen: 'withdrawals'}).params.screen).toBe('Withdrawals');
    expect(notificationRoute({screen: 'points'}).params.params.screen).toBe('Referral');
    expect(notificationRoute({screen: 'profile'}).name).toBe('Profile');
    expect(notificationRoute({screen: 'events'}).params.screen).toBe('Events');
  });

  test('cards open the card when record_id is given', () => {
    expect(notificationRoute({screen: 'cards', recordId: 7}).params.params).toEqual({
      screen: 'NfcCardDetail',
      params: {cardId: 7},
      initial: false,
    });
    expect(notificationRoute({screen: 'cards'}).params.params.screen).toBe('NFCCardPage');
  });

  test('unknown screens go nowhere', () => {
    expect(notificationRoute({screen: 'nope'})).toBeNull();
    expect(notificationRoute({})).toBeNull();
  });
});
