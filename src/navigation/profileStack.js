// Profile and mobile verification (Milestone 2).
import React from 'react';
import {createNativeStackNavigator} from '@react-navigation/native-stack';

import CustomHeader from '../components/customHeader';
import ProfileScreen from '../screens/profile/ProfileScreen';
import VerifyMobileScreen from '../screens/profile/VerifyMobileScreen';
import {PROFILE_SCREENS} from '../screens/profile/profileScreens';

const Stack = createNativeStackNavigator();
const renderHeader = () => <CustomHeader />;

export default function ProfileStack() {
  return (
    <Stack.Navigator initialRouteName={PROFILE_SCREENS.HOME}>
      <Stack.Screen
        name={PROFILE_SCREENS.HOME}
        component={ProfileScreen}
        initialParams={{title: 'Profile'}}
        options={{header: renderHeader}}
      />
      <Stack.Screen
        name={PROFILE_SCREENS.VERIFY_MOBILE}
        component={VerifyMobileScreen}
        initialParams={{title: 'Verify mobile'}}
        options={{header: renderHeader}}
      />
    </Stack.Navigator>
  );
}
