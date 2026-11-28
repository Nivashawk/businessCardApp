// Profile: completion % and checklist, photo, verified mobile (§2.2, §3.7).
import React, {useCallback, useState} from 'react';
import {
  View,
  Text,
  Image,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  Alert,
  StyleSheet,
} from 'react-native';
import {useSelector} from 'react-redux';
import {useFocusEffect} from '@react-navigation/native';
import ImagePicker from 'react-native-image-crop-picker';
import Toast from 'react-native-toast-message';

import {
  useGetProfileCompletionQuery,
  useUpdateProfilePhotoMutation,
} from '../../api/thumpsApi';
import {
  Card,
  Row,
  Pill,
  Button,
  SectionTitle,
  LoadingState,
  ErrorState,
  uiStyles,
} from '../../components/account/ui';
import {ACCOUNT, ACCOUNT_SCREENS} from '../../navigation/navigationRef';
import {colors} from '../../theme/colors';
import {spacing} from '../../theme/spacing';
import {fontSize} from '../../theme/typography';
import {PROFILE_SCREENS} from './profileScreens';
import {checkPhoto, PICKER_OPTIONS} from './photo';

const initials = name =>
  (name || 'U')
    .split(' ')
    .filter(Boolean)
    .map(w => w[0].toUpperCase())
    .join('')
    .slice(0, 2);

const ProgressBar = ({value}) => (
  <View
    style={styles.track}
    accessibilityRole="progressbar"
    accessibilityValue={{min: 0, max: 100, now: value}}>
    <View style={[styles.fill, {width: `${Math.max(0, Math.min(100, value))}%`}]} />
  </View>
);

export default function ProfileScreen({navigation}) {
  const partner =
    useSelector(state => state?.homeData?.data?.result?.data?.partner) ?? {};
  const {data: completion, error, isLoading, isFetching, refetch} =
    useGetProfileCompletionQuery();
  const [updatePhoto, photoState] = useUpdateProfilePhotoMutation();
  // The API has no photo URL to read back, so the picked photo is shown
  // only for this session; otherwise initials are shown.
  const [localPhoto, setLocalPhoto] = useState(null);

  useFocusEffect(
    useCallback(() => {
      refetch();
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []),
  );

  const uploadPicked = async image => {
    const problem = checkPhoto(image);
    if (problem) {
      Toast.show({type: 'error', text1: 'Photo', text2: problem});
      return;
    }
    try {
      const {message} = await updatePhoto({image: image.data}).unwrap();
      setLocalPhoto(image.path);
      Toast.show({type: 'success', text1: 'Photo', text2: message || 'Photo saved.'});
    } catch (e) {
      Toast.show({type: 'error', text1: 'Photo', text2: e?.message});
    }
  };

  const pick = async fromCamera => {
    try {
      const image = fromCamera
        ? await ImagePicker.openCamera(PICKER_OPTIONS)
        : await ImagePicker.openPicker(PICKER_OPTIONS);
      await uploadPicked(image);
    } catch (e) {
      if (e?.code !== 'E_PICKER_CANCELLED') {
        Toast.show({type: 'error', text1: 'Photo', text2: 'Could not open the photo.'});
      }
    }
  };

  const removePhoto = async () => {
    try {
      const {message} = await updatePhoto({remove: true}).unwrap();
      setLocalPhoto(null);
      Toast.show({type: 'success', text1: 'Photo', text2: message || 'Photo removed.'});
    } catch (e) {
      Toast.show({type: 'error', text1: 'Photo', text2: e?.message});
    }
  };

  const onPhotoPress = () => {
    const options = [
      {text: 'Take a photo', onPress: () => pick(true)},
      {text: 'Choose from library', onPress: () => pick(false)},
    ];
    if (completion?.has_photo) {
      options.push({text: 'Remove photo', style: 'destructive', onPress: removePhoto});
    }
    options.push({text: 'Cancel', style: 'cancel'});
    Alert.alert('Profile photo', undefined, options);
  };

  // returnTo is cleared so an earlier "from checkout" visit isn't reused
  const goVerify = () =>
    navigation.navigate(PROFILE_SCREENS.VERIFY_MOBILE, {returnTo: null});

  const onItemPress = item => {
    if (item.key === 'mobile') {
      goVerify();
    } else if (item.key === 'photo') {
      onPhotoPress();
    } else if (item.key === 'business' || item.key === 'business_complete') {
      navigation.navigate('MainTabs', {screen: 'Home'});
    }
  };

  if (isLoading) {
    return (
      <View style={uiStyles.screen}>
        <LoadingState />
      </View>
    );
  }
  if (error && !completion) {
    return (
      <View style={uiStyles.screen}>
        <ErrorState message={error.message} onRetry={refetch} />
      </View>
    );
  }

  const percent = completion?.profile_completion ?? partner.profile_completion ?? 0;
  const verified = !!completion?.mobile_verified;
  const items = completion?.items || [];

  return (
    <ScrollView
      style={uiStyles.screen}
      contentContainerStyle={uiStyles.content}
      refreshControl={
        <RefreshControl refreshing={isFetching} onRefresh={refetch} tintColor={colors.gold} />
      }>
      <View style={styles.hero}>
        <TouchableOpacity
          onPress={onPhotoPress}
          disabled={photoState.isLoading}
          accessibilityRole="button"
          accessibilityLabel={completion?.has_photo ? 'Change profile photo' : 'Add profile photo'}
          style={styles.avatar}>
          {localPhoto ? (
            <Image source={{uri: localPhoto}} style={styles.avatarImage} />
          ) : (
            <Text style={styles.avatarText}>{initials(partner.name)}</Text>
          )}
          <View style={styles.avatarBadge}>
            <Text style={styles.avatarBadgeText}>{photoState.isLoading ? '…' : '✎'}</Text>
          </View>
        </TouchableOpacity>
        <Text style={uiStyles.title}>{partner.name || ' '}</Text>
        {!!partner.email && <Text style={uiStyles.muted}>{partner.email}</Text>}
        {completion?.has_photo && !localPhoto && (
          <Text style={uiStyles.muted}>Photo added</Text>
        )}
      </View>

      <Card highlighted>
        <View style={styles.rowBetween}>
          <Text style={uiStyles.text}>Profile complete</Text>
          <Text style={styles.percent}>{percent}%</Text>
        </View>
        <ProgressBar value={percent} />
        <View style={styles.checklist}>
          {items.map(item => (
            <TouchableOpacity
              key={item.key}
              disabled={item.done}
              onPress={() => onItemPress(item)}
              accessibilityRole="button"
              accessibilityState={{checked: item.done, disabled: item.done}}
              style={styles.checkItem}>
              <Text style={[styles.checkMark, item.done && styles.checkDone]}>
                {item.done ? '✓' : '○'}
              </Text>
              <Text style={[uiStyles.text, styles.checkLabel, item.done && styles.checkLabelDone]}>
                {item.label}
              </Text>
              <Text style={uiStyles.muted}>+{item.weight}%</Text>
            </TouchableOpacity>
          ))}
        </View>
      </Card>

      <SectionTitle>Mobile number</SectionTitle>
      <Card>
        <View style={styles.rowBetween}>
          <Text style={uiStyles.text}>{completion?.mobile || 'Not added'}</Text>
          <Pill label={verified ? 'Verified' : 'Not verified'} tone={verified ? 'good' : 'warn'} />
        </View>
        {!verified && (
          <Text style={[uiStyles.muted, styles.note]}>
            A verified mobile is needed to pay on the website, withdraw points and
            receive referral rewards.
          </Text>
        )}
        <Button
          title={verified ? 'Change number' : 'Verify mobile'}
          variant={verified ? 'secondary' : 'primary'}
          onPress={goVerify}
        />
      </Card>

      <SectionTitle>Account</SectionTitle>
      <Card>
        <TouchableOpacity
          accessibilityRole="button"
          onPress={() => navigation.navigate(ACCOUNT, {screen: ACCOUNT_SCREENS.PLANS})}>
          <Row label="My plan" value="›" />
        </TouchableOpacity>
        <TouchableOpacity
          accessibilityRole="button"
          onPress={() => navigation.navigate(ACCOUNT, {screen: ACCOUNT_SCREENS.ORDERS})}>
          <Row label="Orders & invoices" value="›" />
        </TouchableOpacity>
      </Card>
    </ScrollView>
  );
}

const AVATAR = 96;

const styles = StyleSheet.create({
  hero: {alignItems: 'center', marginVertical: spacing.md, gap: spacing.xs},
  avatar: {
    width: AVATAR,
    height: AVATAR,
    borderRadius: AVATAR / 2,
    backgroundColor: colors.surface,
    borderWidth: 2,
    borderColor: colors.gold,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.sm,
  },
  avatarImage: {width: AVATAR - 4, height: AVATAR - 4, borderRadius: (AVATAR - 4) / 2},
  avatarText: {fontSize: fontSize.heading_2 * 1.3, fontWeight: '700', color: colors.gold},
  avatarBadge: {
    position: 'absolute',
    right: -2,
    bottom: -2,
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: colors.gold,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarBadgeText: {color: colors.background, fontWeight: '700'},
  rowBetween: {flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center'},
  percent: {fontSize: fontSize.heading_2, fontWeight: '700', color: colors.gold},
  track: {
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.surface,
    marginTop: spacing.sm,
    overflow: 'hidden',
  },
  fill: {height: '100%', backgroundColor: colors.gold, borderRadius: 4},
  checklist: {marginTop: spacing.md},
  checkItem: {flexDirection: 'row', alignItems: 'center', minHeight: 44, gap: spacing.sm},
  checkMark: {width: 20, fontSize: fontSize.paragraph_1, color: colors.textSecondary},
  checkDone: {color: colors.status_green},
  checkLabel: {flex: 1},
  checkLabelDone: {color: colors.textSecondary},
  note: {marginTop: spacing.sm},
});
