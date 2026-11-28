import React, {useEffect} from 'react';
import {Provider, useDispatch} from 'react-redux';
import {SafeAreaView, StyleSheet} from 'react-native';
import Toast from 'react-native-toast-message';
import {store} from './redux/store';
import RootNavigator from './navigation/rootNavigation';
import {colors} from './theme/colors';
import {bootstrapSession, sessionEnded} from './redux/slices/auth/sessionSlice';
import {on, SESSION_EVENTS} from './api/sessionEvents';
import UpgradePrompt from './components/account/UpgradePrompt';
import PushGate from './components/account/PushGate';

// Restores the login from storage and reacts when the server ends it.
// Plan refusals are shown by <UpgradePrompt />.
const SessionGate = () => {
  const dispatch = useDispatch();

  useEffect(() => {
    dispatch(bootstrapSession());

    const offEnded = on(SESSION_EVENTS.SESSION_ENDED, () => {
      dispatch(sessionEnded());
      Toast.show({
        type: 'info',
        text1: 'Signed out',
        text2: 'Your login is no longer valid. Please log in again.',
      });
    });

    return offEnded;
  }, [dispatch]);

  return null;
};

const App = () => {
  return (
    <Provider store={store}>
      <SafeAreaView
        style={[styles.safeArea, {backgroundColor: colors.background}]}>
        <SessionGate />
        <PushGate />
        <RootNavigator />
        <UpgradePrompt />
        <Toast />
      </SafeAreaView>
    </Provider>
  );
};

const styles = StyleSheet.create({
  safeArea: {flex: 1, backgroundColor: colors.background},
});

export default App;
