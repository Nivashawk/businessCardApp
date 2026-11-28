import React, {useEffect} from 'react';
import {Provider, useDispatch} from 'react-redux';
import {SafeAreaView, StyleSheet} from 'react-native';
import Toast from 'react-native-toast-message';
import {store} from './redux/store';
import RootNavigator from './navigation/rootNavigation';
import {colors} from './theme/colors';
import {bootstrapSession, sessionEnded} from './redux/slices/auth/sessionSlice';
import {on, SESSION_EVENTS} from './api/sessionEvents';

// Restores the login from storage and reacts when the server ends it.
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

    const offPlan = on(SESSION_EVENTS.PLAN_REFUSED, ({message}) => {
      // TODO(M1): replace with the Upgrade sheet linking to the Plans screen.
      Toast.show({type: 'info', text1: 'Upgrade your plan', text2: message});
    });

    return () => {
      offEnded();
      offPlan();
    };
  }, [dispatch]);

  return null;
};

const App = () => {
  return (
    <Provider store={store}>
      <SafeAreaView
        style={[styles.safeArea, {backgroundColor: colors.background}]}>
        <SessionGate />
        <RootNavigator />
        <Toast />
      </SafeAreaView>
    </Provider>
  );
};

const styles = StyleSheet.create({
  safeArea: {flex: 1, backgroundColor: colors.background},
});

export default App;
