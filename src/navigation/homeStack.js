import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { getHeaderOptions } from '../theme/headerOptions';

import Home from '../screens/home';
import BusinessDetails from '../screens/business/businessDetails';
import BusinessDetails2 from '../screens/business/businessDetails2';
import CreateBusiness from '../screens/business/createBusiness';
import ListBusiness from '../screens/business/listBusiness';
import CreateEvent from '../screens/event/createEvent';
import UpdateEvent from '../screens/event/updateEvent';
import EventList from '../screens/event/eventList';
import GenerateQR from '../screens/scan/generateQR';
import ReferAndEarn from '../screens/referral';
import CustomCamera from '../screens/business/steps/customCamera';
import MyCardsScreen from '../screens/nfc/MyCardsScreen';
import NfcCardDetailScreen from '../screens/nfc/NfcCardDetailScreen';
import NfcActivateScreen from '../screens/nfc/NfcActivateScreen';
import {NFC_SCREENS} from '../screens/nfc/nfcScreens';

import CustomHeader from '../components/customHeader';
import EventDetailScreen from '../screens/event/EventDetailScreen';
import EventInviteScreen from '../screens/event/EventInviteScreen';
import {EVENT_SCREENS} from '../screens/event/eventScreens';

const Stack = createNativeStackNavigator();

export default function HomeStack() {
  return (
    <Stack.Navigator initialRouteName="mainPage">
      <Stack.Screen
        name="mainPage"
        component={Home}
        options={{ header: () => <CustomHeader /> }}
      />
      <Stack.Screen
        name="BusinessDetails"
        component={BusinessDetails}
        options={{ header: () => <CustomHeader title="Details" /> }}
      />
      <Stack.Screen
        name="BusinessDetails2"
        component={BusinessDetails2}
        options={{ header: () => <CustomHeader title="Details" /> }}
      />
      <Stack.Screen
        name="CreateBusiness"
        component={CreateBusiness}
        options={{ headerShown: false }}
      />
      <Stack.Screen
        name="ListBusiness"
        component={ListBusiness}
        options={{ header: () => <CustomHeader title="Details" /> }}
      />
      <Stack.Screen
        name="CreateEvent"
        component={CreateEvent}
        options={{ header: () => <CustomHeader title="Details" /> }}
      />
       <Stack.Screen
        name="UpdateEvents"
        component={UpdateEvent}
        options={{header: () => <CustomHeader title="My Event Update" />}}
      />
      <Stack.Screen
        name="EventList"
        component={EventList}
        options={{ header: () => <CustomHeader title="Details" /> }}
      />
      <Stack.Screen
        name="GenerateQR"
        component={GenerateQR}
        options={{ header: () => <CustomHeader title="Details" /> }}
      />
      <Stack.Screen
        name="Referral"
        component={ReferAndEarn}
        options={{ header: () => <CustomHeader title="Details" /> }}
      />
      <Stack.Screen
        name="CustomCamera"
        component={CustomCamera}
        options={{ headerShown: false}}
      />
      <Stack.Screen
        name={NFC_SCREENS.MY_CARDS}
        component={MyCardsScreen}
        initialParams={{ title: 'My NFC cards' }}
        options={{ header: () => <CustomHeader /> }}
      />
      <Stack.Screen
        name={NFC_SCREENS.DETAIL}
        component={NfcCardDetailScreen}
        initialParams={{ title: 'NFC card' }}
        options={{ header: () => <CustomHeader /> }}
      />
      <Stack.Screen
        name={NFC_SCREENS.ACTIVATE}
        component={NfcActivateScreen}
        initialParams={{ title: 'Activate card' }}
        options={{ header: () => <CustomHeader /> }}
      />
      <Stack.Screen
        name={EVENT_SCREENS.DETAIL}
        component={EventDetailScreen}
        initialParams={{title: 'Event'}}
        options={{header: () => <CustomHeader />}}
      />
      <Stack.Screen
        name={EVENT_SCREENS.INVITE}
        component={EventInviteScreen}
        initialParams={{title: 'Invite people'}}
        options={{header: () => <CustomHeader />}}
      />
    </Stack.Navigator>
  );
}
