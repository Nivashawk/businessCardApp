import React, {useEffect, useRef, useState, useCallback} from 'react';
import {NavigationContainer} from '@react-navigation/native';
import {useSelector} from 'react-redux';
import {ActivityIndicator, View, Image, Text, StyleSheet, Linking} from 'react-native';
import Toast from 'react-native-toast-message';

import AuthNavigator from './authNavigation';
import DrawerNavigation from './drawerNavigation';
import {parseDeepLink, LINK_TYPES} from './deepLinks';
import {rpc} from '../api/apiClient';
import {ENDPOINTS} from '../api/endpoints';
import logo from '../../assets/logo.png';

// All links are handled here (one place) instead of React Navigation's
// `linking` config, so a link is never processed twice.
export default function RootNavigator() {
  const navigationRef = useRef();
  const [readyTree, setReadyTree] = useState(null); // 'app' | 'auth'
  const [pendingLink, setPendingLink] = useState(null);

  const sessionStatus = useSelector(state => state.session.status);
  const isLoading = sessionStatus === 'loading';
  const isAuthenticated = sessionStatus === 'signedIn';
  const tree = isAuthenticated ? 'app' : 'auth';
  const navReady = readyTree === tree;

  const openLink = useCallback(async url => {
    const nav = navigationRef.current;
    if (!nav) {
      return;
    }
    const {type, params} = parseDeepLink(url);

    switch (type) {
      case LINK_TYPES.BUSINESS:
        nav.navigate('MainTabs', {
          screen: 'Home',
          params: {screen: 'BusinessDetails2', params, initial: false},
        });
        break;

      case LINK_TYPES.EVENT: {
        try {
          const result = await rpc(
            ENDPOINTS.EVENT_JOIN,
            params.token ? {token: params.token} : {event_id: params.event_id},
          );
          Toast.show({
            type: result?.status === 'success' ? 'success' : 'error',
            text1: result?.status === 'success' ? result.data?.name || 'Event' : 'Event',
            text2: result?.message,
          });
          // TODO(M6): open the event detail screen with result.data.event_id
          nav.navigate('MainTabs', {screen: 'Events', params: {screen: 'ListEvents'}});
        } catch (e) {
          Toast.show({type: 'error', text1: 'Event', text2: e.message});
        }
        break;
      }

      case LINK_TYPES.PAYMENT_RESULT:
        // TODO(M1): open the Payment Result screen (re-reads order + plan).
        if (params.status) {
          Toast.show({
            type: params.status === 'paid' ? 'success' : 'info',
            text1: 'Payment',
            text2:
              params.status === 'paid'
                ? 'Thank you! We are confirming your order.'
                : `Payment ${params.status}.`,
          });
        }
        break;

      case LINK_TYPES.PROFILE:
        nav.navigate('Profile');
        break;

      default:
        break;
    }
  }, []);

  // Collect links: the one that opened the app, then any while it runs.
  useEffect(() => {
    Linking.getInitialURL()
      .then(url => url && setPendingLink(url))
      .catch(() => {});
    const subscription = Linking.addEventListener('url', ({url}) =>
      setPendingLink(url),
    );
    return () => subscription?.remove?.();
  }, []);

  // Open a pending link once signed in and navigation is mounted.
  useEffect(() => {
    if (pendingLink && isAuthenticated && navReady) {
      const url = pendingLink;
      setPendingLink(null);
      // small delay so nested navigators are mounted
      setTimeout(() => openLink(url), 300);
    }
  }, [pendingLink, isAuthenticated, navReady, openLink]);

  if (isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <Image source={logo} style={styles.logo} resizeMode="contain" />
        <Text style={styles.loadingText}>Loading your experience...</Text>
        {pendingLink && (
          <Text style={styles.pendingLinkText}>Preparing your shared content...</Text>
        )}
        <ActivityIndicator size="large" color="#4A90E2" style={styles.spinner} />
      </View>
    );
  }

  return (
    <NavigationContainer
      key={tree}
      ref={navigationRef}
      onReady={() => setReadyTree(tree)}>
      {isAuthenticated ? <DrawerNavigation /> : <AuthNavigator />}
    </NavigationContainer>
  );
}

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    backgroundColor: '#fff',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  logo: {width: 150, height: 150, marginBottom: 20},
  loadingText: {
    fontSize: 16,
    color: '#555',
    textAlign: 'center',
    marginTop: 10,
    fontWeight: '500',
  },
  pendingLinkText: {
    fontSize: 14,
    color: '#4A90E2',
    textAlign: 'center',
    marginTop: 8,
    fontStyle: 'italic',
  },
  spinner: {marginTop: 20},
});
