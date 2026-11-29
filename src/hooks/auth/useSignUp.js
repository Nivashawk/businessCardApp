import React, {useState, useEffect} from 'react';
import {useNavigation, useRoute} from '@react-navigation/native';
import { useDispatch, useSelector } from 'react-redux';
import { registerUser } from '../../redux/slices/auth/registerSlices';
import Toast from 'react-native-toast-message';

export const useSignUp = () => {
  const dispatch = useDispatch();
  const navigation = useNavigation();
  const route = useRoute();
  
  // Signup is reached from Verify when /api/user/verify answers
  // next_action: proceed_registration (registration token valid 15 minutes).
  const { email: prefilledEmail, registrationToken } = route.params || {};
  
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState(prefilledEmail || '');
  const [referral, setReferral] = useState('');
  const [agree, setAgree] = useState(false);
  const [selectedCode, setSelectedCodeState] = useState('+91'); // dial code shown
  const [countryIso, setCountryIso] = useState('IN'); // ISO code sent to the API
  const setSelectedCode = (dialCode, iso) => {
    setSelectedCodeState(dialCode);
    if (iso) {
      setCountryIso(iso);
    }
  };
  const [phoneError, setPhoneError] = useState('');
  const [nameError, setNameError] = useState('');
  const [emailError, setEmailError] = useState('');
  
  const registerState = useSelector((state) => state.register);

  // Handle registration response (errors are shown by handleSignUp)
  useEffect(() => {
    if (registerState?.data?.result?.status === 'success') {
      Toast.show({
        type: 'success',
        text1: 'Registration Successful',
        text2: 'Welcome! Your account has been created.',
      });
      // Navigation to home will be handled by rootNavigation based on Redux state
    }
  }, [registerState?.data]);

  // Redirect if no registration token (shouldn't happen in normal flow)
  useEffect(() => {
    if (!registrationToken) {
      Toast.show({
        type: 'error',
        text1: 'Session Expired',
        text2: 'Please start from login screen.',
      });
      navigation.navigate('Login');
    }
  }, [registrationToken, navigation]);

  const validateForm = () => {
    let isValid = true;
    
    // Reset errors
    setNameError('');
    setPhoneError('');
    setEmailError('');

    // Validate agreement to terms
    if (!agree) {
      Toast.show({
        type: 'error',
        text1: 'Terms Required',
        text2: 'Please agree to the terms and conditions before signing up',
      });
      return false;
    }

    // Validate name
    if (name.trim().length === 0) {
      setNameError('Please enter your full name');
      isValid = false;
    } else if (name.trim().length < 2) {
      setNameError('Name must be at least 2 characters long');
      isValid = false;
    }

    // Mobile is optional (verified later in the profile). When given, check it.
    const cleanedPhone = phone.replace(/\D/g, '');
    if (cleanedPhone.length > 0) {
      if (countryIso === 'IN' && cleanedPhone.length !== 10) {
        setPhoneError('Please enter a valid 10-digit Indian mobile number');
        isValid = false;
      } else if (cleanedPhone.length < 6 || cleanedPhone.length > 15) {
        setPhoneError('Please enter a valid mobile number');
        isValid = false;
      }
    }

    // Validate email (should be pre-filled and verified)
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!email.trim()) {
      setEmailError('Please enter your email address');
      isValid = false;
    } else if (!emailRegex.test(email.trim())) {
      setEmailError('Please enter a valid email address');
      isValid = false;
    }

    return isValid;
  };

  const handleSignUp = async () => {
    if (!validateForm()) {
      return;
    }

    if (!registrationToken) {
      Toast.show({
        type: 'error',
        text1: 'Session Expired',
        text2: 'Please start from login screen.',
      });
      navigation.navigate('Login');
      return;
    }

    try {
      // Call registration API directly (OTP already verified during login)
      await dispatch(
        registerUser({
          name: name.trim(),
          mobile: phone.replace(/\D/g, '') || undefined,
          email: email.trim().toLowerCase(),
          country_code: countryIso,
          registration_token: registrationToken,
          referral_code: referral.trim() || undefined,
        })
      ).unwrap();
      
    } catch (error) {
      const message =
        typeof error === 'string' ? error : error?.message || 'Registration failed';
      Toast.show({
        type: 'error',
        text1: 'Registration Failed',
        text2: message,
      });
      // The registration token is valid 15 minutes: start again from the e-mail.
      if (/registration token/i.test(message)) {
        navigation.navigate('Login');
      }
    }
  };

  // Navigate back to login
  const navigateToLogin = () => {
    navigation.navigate('Login');
  };

  return {
    // Form state
    name,
    setName,
    phone,
    setPhone,
    email,
    setEmail,
    referral,
    setReferral,
    agree,
    setAgree,
    selectedCode,
    setSelectedCode,
    
    // Validation errors
    phoneError,
    nameError,
    emailError,
    
    // Loading state
    loading: registerState?.loading,
    
    // Actions
    handleSignUp,
    navigateToLogin,
    
    // Flags
    fromLogin: true, // Always true since signup is only accessible from login
  };
};