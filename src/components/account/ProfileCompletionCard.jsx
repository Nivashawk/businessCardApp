// Home: nudges the user to finish the profile and verify the mobile.
// Uses `partner.profile_completion` / `mobile_verified` from /api/home.
import React from 'react';
import {View, Text, TouchableOpacity, StyleSheet} from 'react-native';
import {colors} from '../../theme/colors';
import {spacing} from '../../theme/spacing';
import {fontSize} from '../../theme/typography';

export default function ProfileCompletionCard({partner, onPress}) {
  const percent = Number(partner?.profile_completion);
  if (!partner || !Number.isFinite(percent)) {
    return null; // older server reply without the Phase 7 keys
  }
  const verified = partner.mobile_verified === true;
  if (percent >= 100 && verified) {
    return null;
  }

  return (
    <TouchableOpacity
      style={styles.card}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`Profile ${percent}% complete. ${verified ? '' : 'Mobile not verified. '}Open profile`}>
      <View style={styles.row}>
        <Text style={styles.title}>Your profile is {percent}% complete</Text>
        <Text style={styles.arrow}>›</Text>
      </View>
      <View style={styles.track}>
        <View style={[styles.fill, {width: `${Math.max(0, Math.min(100, percent))}%`}]} />
      </View>
      {!verified && (
        <Text style={styles.text}>
          Verify your mobile number to buy plans, withdraw points and get referral rewards.
        </Text>
      )}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    marginHorizontal: spacing.md,
    marginTop: spacing.md,
    padding: spacing.md,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.gold,
    backgroundColor: colors.secondary,
  },
  row: {flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center'},
  title: {fontSize: fontSize.paragraph_2, fontWeight: '700', color: colors.text_color_1},
  arrow: {fontSize: fontSize.heading_2, color: colors.gold},
  track: {
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.surface,
    marginTop: spacing.sm,
    overflow: 'hidden',
  },
  fill: {height: '100%', backgroundColor: colors.gold},
  text: {fontSize: fontSize.paragraph_3, color: colors.textSecondary, marginTop: spacing.sm},
});
