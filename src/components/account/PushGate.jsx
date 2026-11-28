// Push wiring for the whole app (§3.5):
//  - after sign-in: ask permission, send the token, follow token changes
//  - a tap on a push (app closed or in background): open its screen, mark read
//  - a push while the app is open: in-app toast and a fresh badge
import {useEffect, useState} from 'react';
import {useDispatch, useSelector} from 'react-redux';
import Toast from 'react-native-toast-message';

import {thumpsApi} from '../../api/thumpsApi';
import {selectIsSignedIn} from '../../redux/slices/auth/sessionSlice';
import {getPushProvider, pushTarget} from '../../services/push';
import {syncPushToken} from '../../services/pushRegistration';
import {openNotificationTarget} from '../../navigation/notificationRoutes';

const OPEN_RETRY_MS = 300;
const OPEN_MAX_TRIES = 20; // the app tree may still be mounting after login

export default function PushGate() {
  const dispatch = useDispatch();
  const signedIn = useSelector(selectIsSignedIn);
  const [pending, setPending] = useState(null);

  // Taps and foreground messages (listeners live for the whole app).
  useEffect(() => {
    const provider = getPushProvider();
    if (!provider) {
      return undefined;
    }
    provider
      .getInitialNotification()
      .then(m => m && setPending(pushTarget(m)))
      .catch(() => {});

    const offOpened = provider.onNotificationOpened(m => m && setPending(pushTarget(m)));
    const offMessage = provider.onMessage(m => {
      dispatch(thumpsApi.util.invalidateTags(['Notifications']));
      if (m?.title || m?.body) {
        Toast.show({
          type: 'info',
          text1: m.title,
          text2: m.body,
          onPress: () => {
            Toast.hide();
            setPending(pushTarget(m));
          },
        });
      }
    });
    return () => {
      offOpened?.();
      offMessage?.();
    };
  }, [dispatch]);

  // Register the token once signed in; follow token changes.
  useEffect(() => {
    const provider = getPushProvider();
    if (!provider || !signedIn) {
      return undefined;
    }
    syncPushToken();
    const offRefresh = provider.onTokenRefresh(token => syncPushToken({token}));
    return () => offRefresh?.();
  }, [signedIn]);

  // Open a tapped push once the signed-in app is on screen.
  useEffect(() => {
    if (!pending || !signedIn) {
      return undefined;
    }
    let tries = 0;
    const timer = setInterval(() => {
      tries += 1;
      if (openNotificationTarget(pending) || tries >= OPEN_MAX_TRIES) {
        clearInterval(timer);
        if (pending.notificationId) {
          dispatch(
            thumpsApi.endpoints.markNotificationsRead.initiate({ids: [pending.notificationId]}),
          );
        }
        setPending(null);
      }
    }, OPEN_RETRY_MS);
    return () => clearInterval(timer);
  }, [pending, signedIn, dispatch]);

  return null;
}
