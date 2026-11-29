// Firebase Phone Authentication provider (API_REFERENCE §3.7).
//
// NOT IMPORTED YET. To switch it on:
//   1. npm install @react-native-firebase/app @react-native-firebase/auth
//   2. Add android/app/google-services.json and ios/<App>/GoogleService-Info.plist
//      from the Thumps Firebase project (the same project as push), and the
//      native setup from https://rnfirebase.io (google-services Gradle plugin,
//      `use_frameworks! :linkage => :static` + FirebaseApp.configure() on iOS).
//   3. Android: add the app's SHA-1 and SHA-256 to the Firebase project
//      (Play Integrity / SafetyNet), otherwise SMS codes are refused.
//   4. Uncomment `import './src/services/firebasePhoneAuth';` in index.js.
//
// Firebase is used only to prove the number: the app sends the ID token to
// /api/profile/mobile/verify and signs out of Firebase again.

import {
  getAuth,
  signInWithPhoneNumber,
  onAuthStateChanged,
  signOut,
} from '@react-native-firebase/auth';
import {registerPhoneAuthProvider} from './phoneAuth';

registerPhoneAuthProvider({
  async sendCode(e164, {onAutoVerified} = {}) {
    const auth = getAuth();
    // Android may read the SMS and sign in without the user typing the code.
    let unsubscribe = () => {};
    if (onAutoVerified) {
      unsubscribe = onAuthStateChanged(auth, async user => {
        if (user && user.phoneNumber === e164) {
          unsubscribe();
          try {
            onAutoVerified(await user.getIdToken(true));
          } catch (e) {
            // the user can still type the code
          }
        }
      });
    }
    try {
      const confirmation = await signInWithPhoneNumber(auth, e164);
      return {confirmation, unsubscribe};
    } catch (e) {
      unsubscribe();
      throw e;
    }
  },

  async confirmCode(handle, code) {
    handle?.unsubscribe?.();
    const credential = await handle.confirmation.confirm(code);
    return credential.user.getIdToken(true);
  },

  async signOut() {
    const auth = getAuth();
    if (auth.currentUser) {
      await signOut(auth);
    }
  },
});
