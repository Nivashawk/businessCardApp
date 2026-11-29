// Header bell with the unread count (`unread_count`, §2.13).
import React from 'react';
import {View, Text, TouchableOpacity, StyleSheet} from 'react-native';
import Svg, {Path} from 'react-native-svg';
import {useNavigation} from '@react-navigation/native';

import {useGetUnreadCountQuery} from '../../api/thumpsApi';
import {ACCOUNT, ACCOUNT_SCREENS} from '../../navigation/navigationRef';
import {colors} from '../../theme/colors';

const POLL_MS = 60 * 1000; // pushes refresh it at once; this is the fallback

const BellIcon = ({size, color}) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path
      d="M18 8a6 6 0 1 0-12 0c0 7-3 9-3 9h18s-3-2-3-9M13.73 21a2 2 0 0 1-3.46 0"
      stroke={color}
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);

export default function NotificationBell({size = 22, style}) {
  const navigation = useNavigation();
  const {data: unread = 0} = useGetUnreadCountQuery(undefined, {
    pollingInterval: POLL_MS,
    refetchOnMountOrArgChange: 30,
  });

  const label = unread > 99 ? '99+' : String(unread);

  return (
    <TouchableOpacity
      onPress={() => navigation.navigate(ACCOUNT, {screen: ACCOUNT_SCREENS.NOTIFICATIONS})}
      style={style}
      activeOpacity={0.7}
      accessibilityRole="button"
      accessibilityLabel={unread ? `Notifications, ${unread} unread` : 'Notifications'}>
      <BellIcon size={size} color={colors.gold} />
      {unread > 0 && (
        <View style={styles.badge}>
          <Text style={styles.badgeText}>{label}</Text>
        </View>
      )}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  badge: {
    position: 'absolute',
    top: -6,
    right: -8,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    paddingHorizontal: 4,
    backgroundColor: colors.status_red,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.background,
  },
  badgeText: {color: '#fff', fontSize: 10, fontWeight: '700'},
});
