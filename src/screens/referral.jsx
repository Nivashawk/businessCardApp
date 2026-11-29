import React, {useEffect, useState} from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  FlatList,
  Share,
  ScrollView,
  Dimensions,
  Platform,
  Animated,
} from 'react-native';
import {useDispatch, useSelector} from 'react-redux';
import {invite} from '../redux/slices/referral/inviteSlices';
import {getReferrals} from '../redux/slices/referral/getReferralsSlices';
import { colors } from '../theme/colors';
import {useFocusEffect, useNavigation} from '@react-navigation/native';
import {useGetPointsQuery} from '../api/thumpsApi';
import {ACCOUNT, ACCOUNT_SCREENS} from '../navigation/navigationRef';
import {formatMoney, formatDate as formatDay} from '../utils/format';
import {rewardLines, withdrawBlocker} from './points/pointsLogic';
import {WithdrawalCard} from './points/WithdrawalsScreen';

const {width} = Dimensions.get('window');

const ReferAndEarn = () => {
  const dispatch = useDispatch();
  const [fadeAnim] = useState(new Animated.Value(0));
  const [slideAnim] = useState(new Animated.Value(50));

  const inviteData = useSelector(state => state.invite?.data?.result ?? {});
  const MyReferralList = useSelector(
    state => state.getMyReferrals?.data?.result?.data ?? [],
  );

  const navigation = useNavigation();
  // Points, rewards and withdrawals come from /api/points (never hard-coded).
  const {data: points, refetch: refetchPoints} = useGetPointsQuery();
  const rules = rewardLines(points?.rules);
  const blocker = points ? withdrawBlocker(points) : null;
  const inProgress = points?.withdrawal?.in_progress;
  const openAccount = screen => navigation.navigate(ACCOUNT, {screen});

  useFocusEffect(
    React.useCallback(() => {
      refetchPoints();
    }, [refetchPoints]),
  );

  useEffect(() => {
    dispatch(invite());
    dispatch(getReferrals());

    // Fade in animation
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 800,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 800,
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  const handleShare = async () => {
    try {
      const result = await Share.share({
        message: inviteData.referral_message || 
          `Join me on this amazing app! Use my referral code: ${inviteData.referral_code}`,
        title: 'Share referral code',
      });

      if (result.action === Share.sharedAction) {
        console.log('Shared successfully');
      }
    } catch (error) {
      console.error('Error sharing:', error.message);
    }
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-GB', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric'
    });
  };

  const renderReferralItem = ({item, index}) => (
    <Animated.View 
      style={[
        styles.referralCard,
        {
          opacity: fadeAnim,
          transform: [
            {
              translateY: slideAnim.interpolate({
                inputRange: [0, 50],
                outputRange: [0, 50],
              })
            }
          ]
        }
      ]}
    >
      <View style={styles.cardHeader}>
        <View style={styles.avatarContainer}>
          <Text style={styles.avatarText}>
            {item.name.charAt(0).toUpperCase()}
          </Text>
        </View>
        <View style={styles.cardInfo}>
          <Text style={styles.name}>{item.name}</Text>
          <Text style={styles.email}>{item.email}</Text>
          <Text style={styles.date}>Joined: {formatDate(item.create_date)}</Text>
        </View>
      </View>
      
      <View style={styles.cardFooter}>
        <View style={styles.statusContainer}>
          <View style={[
            styles.statusDot,
            {backgroundColor: item.status === 'subscribed' ? colors.status_green : colors.gold}
          ]} />
          <Text style={[
            styles.status,
            {color: item.status === 'subscribed' ? colors.status_green : colors.gold}
          ]}>
            {item.status === 'subscribed' ? 'Active' : 'Pending'}
          </Text>
        </View>
      </View>
    </Animated.View>
  );

  const renderEmptyState = () => (
    <View style={styles.emptyState}>
      <Text style={styles.emptyStateIcon}>👥</Text>
      <Text style={styles.emptyStateTitle}>No Referrals Yet</Text>
      <Text style={styles.emptyStateText}>
        Start sharing your referral code to earn rewards!
      </Text>
    </View>
  );

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      {/* Header */}
      <Animated.View 
        style={[
          styles.header,
          {
            opacity: fadeAnim,
            transform: [{translateY: slideAnim}]
          }
        ]}
      >
        <Text style={styles.heading}>Refer & Earn</Text>
        <Text style={styles.subHeading}>
          Invite friends and earn rewards together
        </Text>
      </Animated.View>

      {/* Stats Cards */}
      <Animated.View 
        style={[
          styles.statsContainer,
          {
            opacity: fadeAnim,
            transform: [{translateY: slideAnim}]
          }
        ]}
      >
        <View style={styles.statCard}>
          <Text style={styles.statNumber}>{MyReferralList.length}</Text>
          <Text style={styles.statLabel}>Total Referrals</Text>
        </View>
        <View style={styles.statCard}>
          <Text style={styles.statNumber}>{points?.balance ?? '–'}</Text>
          <Text style={styles.statLabel}>Points</Text>
        </View>
        <View style={styles.statCard}>
          <Text style={styles.statNumber}>
            {points ? formatMoney(points.value, points.currency) : '–'}
          </Text>
          <Text style={styles.statLabel}>Worth</Text>
        </View>
      </Animated.View>

      {/* Referral Code Card */}
      <Animated.View 
        style={[
          styles.referralBox,
          {
            opacity: fadeAnim,
            transform: [{translateY: slideAnim}]
          }
        ]}
      >
        <View style={styles.referralHeader}>
          <Text style={styles.referralTitle}>Your Referral Code</Text>
          <Text style={styles.referralSubtitle}>
            Share this code with friends
          </Text>
        </View>
        
        <View style={styles.codeContainer}>
          <Text style={styles.referralCode}>
            {inviteData.referral_code || 'LOADING...'}
          </Text>
        </View>

        <TouchableOpacity 
          style={styles.shareButton} 
          onPress={handleShare}
          activeOpacity={0.8}
        >
          <Text style={styles.shareIcon}>📤</Text>
          <Text style={styles.shareText}>Share Now</Text>
        </TouchableOpacity>

        {rules.length > 0 && (
          <View style={styles.rewardInfo}>
            {rules.map(line => (
              <Text key={line} style={styles.rewardText}>
                💰 {line}
              </Text>
            ))}
            <Text style={styles.rewardNote}>
              Rewards for a friend are given once they verify their mobile number.
            </Text>
          </View>
        )}
      </Animated.View>

      {/* Points & withdrawals */}
      <Animated.View
        style={[
          styles.redeemBox,
          styles.pointsBox,
          {
            opacity: fadeAnim,
            transform: [{translateY: slideAnim}]
          }
        ]}
      >
        <View style={styles.pointsRow}>
          <View style={styles.redeemContent}>
            <Text style={styles.redeemAmount}>{points?.cash_points ?? 0}</Text>
            <Text style={styles.redeemLabel}>Cash points (can be withdrawn)</Text>
          </View>
          <TouchableOpacity
            style={[styles.redeemButton, {opacity: blocker ? 0.5 : 1}]}
            disabled={!points || !!blocker}
            onPress={() => openAccount(ACCOUNT_SCREENS.WITHDRAW)}
            accessibilityRole="button"
            accessibilityHint={blocker || undefined}
          >
            <Text style={styles.redeemButtonText}>Withdraw</Text>
          </TouchableOpacity>
        </View>

        {!!blocker && !inProgress && (
          <Text style={styles.pointsNote}>{blocker}</Text>
        )}
        {!!points && (
          <Text style={styles.pointsNote}>
            Use up to {points.checkout_max_percent}% of an order in points on the
            website. Points expire after {points.expiry_days} days.
          </Text>
        )}
        {(points?.expiring_soon || []).map((e, i) => (
          <Text key={`${e.date || e.expires_on}-${i}`} style={styles.expiring}>
            ⏳ {e.points} points expire on {formatDay(e.expires_on || e.date)}
          </Text>
        ))}

        <View style={styles.pointsLinks}>
          <TouchableOpacity onPress={() => openAccount(ACCOUNT_SCREENS.POINTS_HISTORY)}>
            <Text style={styles.pointsLink}>Points history ›</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={() => openAccount(ACCOUNT_SCREENS.WITHDRAWALS)}>
            <Text style={styles.pointsLink}>My withdrawals ›</Text>
          </TouchableOpacity>
        </View>
      </Animated.View>

      {!!inProgress && (
        <View style={styles.inProgress}>
          <Text style={styles.historyHeading}>Withdrawal in progress</Text>
          <WithdrawalCard item={inProgress} />
        </View>
      )}

      {/* Referral History */}
      <Animated.View 
        style={[
          styles.historySection,
          {
            opacity: fadeAnim,
            transform: [{translateY: slideAnim}]
          }
        ]}
      >
        <Text style={styles.historyHeading}>Referral History</Text>
        
        <FlatList
          data={MyReferralList}
          keyExtractor={(item) => item.id.toString()}
          renderItem={renderReferralItem}
          ListEmptyComponent={renderEmptyState}
          scrollEnabled={false}
          contentContainerStyle={styles.listContainer}
        />
      </Animated.View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  pointsBox: {flexDirection: 'column', alignItems: 'stretch'},
  pointsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  pointsNote: {color: colors.textSecondary, fontSize: 12, marginTop: 10},
  expiring: {color: colors.gold, fontSize: 12, marginTop: 6},
  pointsLinks: {flexDirection: 'row', justifyContent: 'space-between', marginTop: 14},
  pointsLink: {color: colors.gold, fontWeight: '700', paddingVertical: 6},
  rewardNote: {color: colors.textSecondary, fontSize: 11, marginTop: 6},
  inProgress: {marginHorizontal: 20, marginBottom: 20},
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  header: {
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 10,
  },
  heading: {
    fontSize: 28,
    fontWeight: '700',
    color: colors.text_color_1,
    marginBottom: 5,
    textShadowColor: colors.shadow,
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 4,
  },
  subHeading: {
    fontSize: 16,
    color: colors.textSecondary,
    fontWeight: '400',
  },
  statsContainer: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    marginBottom: 20,
    gap: 10,
  },
  statCard: {
    flex: 1,
    backgroundColor: colors.secondary,
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
    shadowColor: colors.shadow,
    shadowOffset: {width: 0, height: 4},
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
  },
  statNumber: {
    fontSize: 24,
    fontWeight: '700',
    color: colors.gold,
    marginBottom: 4,
    textShadowColor: colors.gold + '40',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },
  statLabel: {
    fontSize: 12,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  referralBox: {
    backgroundColor: colors.primary,
    borderRadius: 20,
    marginHorizontal: 20,
    marginBottom: 20,
    padding: 24,
    borderWidth: 1,
    borderColor: colors.border,
    shadowColor: colors.gold,
    shadowOffset: {width: 0, height: 8},
    shadowOpacity: 0.4,
    shadowRadius: 16,
    elevation: 12,
    position: 'relative',
    overflow: 'hidden',
  },
  referralHeader: {
    alignItems: 'center',
    marginBottom: 20,
  },
  referralTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: colors.text_color_1,
    marginBottom: 4,
    textShadowColor: colors.shadow,
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 4,
  },
  referralSubtitle: {
    fontSize: 14,
    color: colors.textSecondary,
  },
  codeContainer: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    paddingVertical: 16,
    paddingHorizontal: 20,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: colors.border,
    shadowColor: colors.gold,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  referralCode: {
    fontSize: 24,
    fontWeight: '700',
    color: colors.gold,
    textAlign: 'center',
    letterSpacing: 2,
    textShadowColor: colors.gold + '60',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 3,
  },
  shareButton: {
    backgroundColor: colors.gold,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 25,
    marginBottom: 16,
    gap: 8,
    shadowColor: colors.gold,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 8,
    elevation: 6,
  },
  shareIcon: {
    fontSize: 16,
  },
  shareText: {
    color: colors.background,
    fontWeight: '600',
    fontSize: 16,
  },
  rewardInfo: {
    alignItems: 'center',
    backgroundColor: colors.surface + '40',
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border + '40',
  },
  rewardText: {
    color: colors.textSecondary,
    fontSize: 14,
    fontWeight: '500',
  },
  redeemBox: {
    backgroundColor: colors.secondary,
    marginHorizontal: 20,
    marginBottom: 20,
    padding: 20,
    borderRadius: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderColor: colors.border,
    shadowColor: colors.shadow,
    shadowOffset: {width: 0, height: 4},
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
  },
  redeemContent: {
    flex: 1,
  },
  redeemAmount: {
    fontSize: 24,
    fontWeight: '700',
    color: colors.gold,
    marginBottom: 4,
    textShadowColor: colors.gold + '40',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },
  redeemLabel: {
    fontSize: 14,
    color: colors.textSecondary,
  },
  redeemButton: {
    backgroundColor: colors.gold,
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 20,
    shadowColor: colors.gold,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
    elevation: 4,
  },
  redeemButtonText: {
    color: colors.background,
    fontWeight: '600',
    fontSize: 14,
  },
  historySection: {
    paddingHorizontal: 20,
    paddingBottom: 20,
  },
  historyHeading: {
    fontSize: 20,
    fontWeight: '600',
    color: colors.text_color_1,
    marginBottom: 16,
  },
  listContainer: {
    paddingBottom: 20,
  },
  referralCard: {
    backgroundColor: colors.secondary,
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: colors.border,
    shadowColor: colors.shadow,
    shadowOffset: {width: 0, height: 4},
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  avatarContainer: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: colors.gold,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
    shadowColor: colors.gold,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.4,
    shadowRadius: 6,
    elevation: 3,
  },
  avatarText: {
    color: colors.background,
    fontSize: 18,
    fontWeight: '600',
  },
  cardInfo: {
    flex: 1,
  },
  name: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.text_color_1,
    marginBottom: 2,
  },
  email: {
    fontSize: 14,
    color: colors.textSecondary,
    marginBottom: 2,
  },
  date: {
    fontSize: 12,
    color: colors.textSecondary,
    opacity: 0.8,
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: colors.border + '40',
  },
  statusContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    shadowColor: 'currentColor',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.6,
    shadowRadius: 3,
  },
  status: {
    fontSize: 14,
    fontWeight: '500',
  },
  earned: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.gold,
    textShadowColor: colors.gold + '40',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 40,
    backgroundColor: colors.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    marginTop: 10,
  },
  emptyStateIcon: {
    fontSize: 48,
    marginBottom: 16,
    opacity: 0.6,
  },
  emptyStateTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: colors.text_color_1,
    marginBottom: 8,
  },
  emptyStateText: {
    fontSize: 14,
    color: colors.textSecondary,
    textAlign: 'center',
    paddingHorizontal: 20,
  },
});

export default ReferAndEarn;