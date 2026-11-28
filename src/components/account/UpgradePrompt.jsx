// Shown whenever a route refuses an action because of the plan
// (`plan_limit` / `plan_feature`, API_REFERENCE §1.6). apiClient emits
// PLAN_REFUSED; this sheet explains it and links to the Plans screen.
import React, {useEffect, useState} from 'react';
import {Modal, View, Text, Pressable, StyleSheet} from 'react-native';

import {on, SESSION_EVENTS} from '../../api/sessionEvents';
import {navigateToAccount, ACCOUNT_SCREENS} from '../../navigation/navigationRef';
import {Button} from './ui';
import {colors} from '../../theme/colors';
import {spacing} from '../../theme/spacing';
import {fontSize} from '../../theme/typography';

export default function UpgradePrompt() {
  const [refusal, setRefusal] = useState(null);

  useEffect(() => on(SESSION_EVENTS.PLAN_REFUSED, payload => setRefusal(payload)), []);

  const close = () => setRefusal(null);
  const seePlans = () => {
    close();
    navigateToAccount(ACCOUNT_SCREENS.PLANS);
  };

  const isLimit = refusal?.errorCode === 'plan_limit';

  return (
    <Modal
      visible={!!refusal}
      transparent
      animationType="slide"
      onRequestClose={close}
      statusBarTranslucent>
      <Pressable style={styles.backdrop} onPress={close} accessibilityLabel="Close">
        <Pressable style={styles.sheet} onPress={() => {}}>
          <View style={styles.handle} />
          <Text style={styles.title} accessibilityRole="header">
            {isLimit ? "You've reached your plan's limit" : 'Not included in your plan'}
          </Text>
          <Text style={styles.message}>
            {refusal?.message || 'Upgrade your plan to use this.'}
          </Text>
          <Button title="See plans" onPress={seePlans} />
          <Button title="Not now" variant="secondary" onPress={close} />
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0,0,0,0.6)',
  },
  sheet: {
    backgroundColor: colors.secondary,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: spacing.lg,
    paddingBottom: spacing.xl,
    borderTopWidth: 1,
    borderColor: colors.gold,
  },
  handle: {
    alignSelf: 'center',
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.border,
    marginBottom: spacing.md,
  },
  title: {
    fontSize: fontSize.heading_2,
    fontWeight: '700',
    color: colors.gold,
    marginBottom: spacing.sm,
  },
  message: {
    fontSize: fontSize.paragraph_2,
    color: colors.text_color_1,
    marginBottom: spacing.md,
  },
});
