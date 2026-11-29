import {useState, useRef, useCallback, useEffect} from 'react';
import {useNavigation, useRoute} from '@react-navigation/native';
import {useDispatch, useSelector} from 'react-redux';
import {resetOTPData, sendOTP} from '../../redux/slices/auth/sendOTPSlices';
import {loginUser, NEXT_ACTION} from '../../redux/slices/auth/loginSlices';
import Toast from 'react-native-toast-message';
import {Alert} from 'react-native';
import {rpc} from '../../api/apiClient';
import {ENDPOINTS} from '../../api/endpoints';
import {normalizeResult} from '../../api/normalize';

// 'login': the code signs in (/api/user/verify).
// 'reactivate': the code reactivates a deactivated account
// (/api/account/reactivate); that does not sign in, so a new code is sent
// and the screen goes back to 'login' (API_REFERENCE §2.1).
export const OTP_MODE = {LOGIN: 'login', REACTIVATE: 'reactivate'};

export const useOTPVerification = () => {
  const dispatch = useDispatch();
  const navigation = useNavigation();
  const route = useRoute();
  const {purpose, email} = route.params;
  
  // Redux state selectors
  const otpState = useSelector(state => state.OTPData);
  const registerState = useSelector(state => state.register);
  const loginState = useSelector(state => state.login);
  
  const {data} = otpState;

  // Local state
  const [otp, setOtp] = useState(Array(6).fill(''));
  const [timer, setTimer] = useState(60);
  const [resendText, setResendText] = useState(`OTP sent to `);
  const [isVerifying, setIsVerifying] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const [mode, setMode] = useState(OTP_MODE.LOGIN);
  
  // Refs
  const inputRefs = useRef([]);
  const intervalRef = useRef(null);

  // Check if any API call is loading
  const isLoading = registerState?.loading || loginState?.loading || isVerifying || isResending;

  const startTimer = useCallback(() => {
    setTimer(60);
    setResendText(`OTP sent to ${email}`);
    if (intervalRef.current) clearInterval(intervalRef.current);

    intervalRef.current = setInterval(() => {
      setTimer(prevTimer => {
        if (prevTimer === 1) {
          clearInterval(intervalRef.current);
          setResendText('Resend OTP');
          return 0;
        }
        return prevTimer - 1;
      });
    }, 1000);
  }, [email]);

  useEffect(() => {
    startTimer();
    return () => clearInterval(intervalRef.current);
  }, [startTimer]);

  const handleResendOTP = useCallback(async () => {
    if (isResending || timer > 0) return;
    
    try {
      setIsResending(true);
      
      // Dispatch the resend OTP action
      const result = await dispatch(sendOTP({
        email,
        purpose
      })).unwrap();
      
      if (result.status === "success") {
        startTimer();
        Toast.show({
          type: 'success',
          text1: 'OTP Resent',
          text2: 'A new verification code has been sent to your email',
        });
      } else if(result.status === "error"){
        Toast.show({
          type: 'error',
          text1: 'OTP Resend Failed',
          text2: result.message,
        });
      }
    } catch (error) {
      Toast.show({
        type: 'error',
        text1: 'Resend Failed',
        text2: error.message || 'Failed to resend OTP. Please try again.',
      });
    } finally {
      setIsResending(false);
    }
  }, [dispatch, email, purpose, startTimer, isResending, timer]);

  const handleChange = useCallback(
    (text, index) => {
      if (text.length > 1) return;
      const newOtp = [...otp];
      newOtp[index] = text;
      setOtp(newOtp);
      if (text && index < otp.length - 1) {
        inputRefs.current[index + 1]?.focus();
      }
    },
    [otp, inputRefs],
  );

  const handleKeyPress = useCallback(
    (event, index) => {
      if (event.nativeEvent.key === 'Backspace' && !otp[index] && index > 0) {
        inputRefs.current[index - 1]?.focus();
      }
    },
    [otp, inputRefs],
  );

  const handleWrongePhoneNumber = useCallback(() => {
    if (isLoading) return; // Prevent navigation during loading
    
    dispatch(resetOTPData());
    navigation.goBack();
  }, [navigation, isLoading]);

  const clearBoxes = useCallback(() => {
    setOtp(Array(6).fill(''));
    inputRefs.current[0]?.focus();
  }, []);

  // Sends a fresh code (the token in OTPData is replaced by the new one).
  const requestNewCode = useCallback(async () => {
    const result = await dispatch(sendOTP({email, purpose})).unwrap();
    if (result?.status !== 'success') {
      throw new Error(result?.message || 'Could not send a new code.');
    }
    startTimer();
  }, [dispatch, email, purpose, startTimer]);

  const startReactivation = useCallback(async () => {
    try {
      setIsResending(true);
      await requestNewCode();
      setMode(OTP_MODE.REACTIVATE);
      clearBoxes();
      Toast.show({
        type: 'info',
        text1: 'Reactivate your account',
        text2: `Enter the new code we sent to ${email}.`,
      });
    } catch (e) {
      Toast.show({type: 'error', text1: 'Reactivate', text2: e?.message});
    } finally {
      setIsResending(false);
    }
  }, [requestNewCode, clearBoxes, email]);

  const reactivate = useCallback(
    async enteredOTP => {
      const result = await rpc(ENDPOINTS.ACCOUNT_REACTIVATE, {
        email: email.trim().toLowerCase(),
        otp: enteredOTP,
        token: data?.result?.token,
      });
      const {ok, message, raw} = normalizeResult(result);
      // "info" = the account was already active: just log in
      if (!ok) {
        throw new Error(message || 'Could not reactivate the account.');
      }
      setMode(OTP_MODE.LOGIN);
      clearBoxes();
      await requestNewCode();
      Toast.show({
        type: 'success',
        text1: raw?.status === 'info' ? 'Account is active' : 'Account reactivated',
        text2: 'Enter the new code we sent to log in.',
      });
    },
    [email, data, clearBoxes, requestNewCode],
  );

  const handleVerifyOTP = useCallback(async () => {
    if (isLoading) return; // Prevent multiple calls
    
    if (!otp.every(value => value !== '')) {
      Toast.show({
        type: 'error',
        text1: 'Incomplete OTP',
        text2: 'Please enter all 6 digits of the verification code.',
      });
      return;
    }

    const enteredOTP = otp.join('');

    if (mode === OTP_MODE.REACTIVATE) {
      try {
        setIsVerifying(true);
        await reactivate(enteredOTP);
      } catch (e) {
        Toast.show({type: 'error', text1: 'Reactivate', text2: e?.message});
        clearBoxes();
      } finally {
        setIsVerifying(false);
      }
      return;
    }

    try {
      setIsVerifying(true);

      const {result} = await dispatch(
        loginUser({email, otp: enteredOTP, token: data?.result?.token}),
      ).unwrap();

      if (result?.next_action === NEXT_ACTION.LOGIN_SUCCESS) {
        Toast.show({
          type: 'success',
          text1: 'Login Successful',
          text2: 'Welcome back!',
        });
        // rootNavigation switches to the app when the session is signed in
      } else if (result?.next_action === NEXT_ACTION.PROCEED_REGISTRATION) {
        Toast.show({
          type: 'info',
          text1: 'Create your account',
          text2: 'Please complete your registration.',
        });
        navigation.navigate('Signup', {
          email: result.email || email,
          registrationToken: result.registration_token,
        });
      }
    } catch (error) {
      // error is the rejection payload: {message, nextAction}
      const message = error?.message || 'Invalid OTP. Please try again.';
      Toast.show({
        type: 'error',
        text1:
          error?.nextAction === NEXT_ACTION.BLOCKED_INACTIVE
            ? 'Account deactivated'
            : error?.nextAction === NEXT_ACTION.BLOCKED_DELETED
            ? 'Account deleted'
            : 'Verification Failed',
        text2: message,
      });
      clearBoxes();
      if (error?.nextAction === NEXT_ACTION.BLOCKED_INACTIVE) {
        Alert.alert(
          'Account deactivated',
          'Your account and business cards are switched off. Reactivate them to log in again?',
          [
            {text: 'Not now', style: 'cancel'},
            {text: 'Reactivate', onPress: startReactivation},
          ],
        );
      }
    } finally {
      setIsVerifying(false);
    }
  }, [dispatch, navigation, otp, data, email, isLoading, mode, reactivate, clearBoxes, startReactivation]);



  return {
    mode,
    otp,
    inputRefs,
    timer,
    resendText,
    isLoading,
    isVerifying,
    isResending,
    handleChange,
    handleKeyPress,
    handleResendOTP,
    handleWrongePhoneNumber,
    handleVerifyOTP,
  };
};