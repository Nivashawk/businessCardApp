// Small building blocks shared by the plan, payment and order screens.
import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ActivityIndicator,
  StyleSheet,
} from 'react-native';
import {colors} from '../../theme/colors';
import {fontSize} from '../../theme/typography';
import {spacing} from '../../theme/spacing';

export const Card = ({children, style, highlighted}) => (
  <View style={[styles.card, highlighted && styles.cardHighlighted, style]}>
    {children}
  </View>
);

export const SectionTitle = ({children}) => (
  <Text style={styles.sectionTitle}>{children}</Text>
);

export const Row = ({label, value, strong}) => (
  <View style={styles.row}>
    <Text style={[styles.rowLabel, strong && styles.strong]}>{label}</Text>
    <Text style={[styles.rowValue, strong && styles.strong]}>{value}</Text>
  </View>
);

export const Button = ({
  title,
  onPress,
  variant = 'primary',
  disabled,
  loading,
  style,
}) => {
  const isPrimary = variant === 'primary';
  return (
    <TouchableOpacity
      accessibilityRole="button"
      accessibilityState={{disabled: !!(disabled || loading)}}
      onPress={onPress}
      disabled={disabled || loading}
      style={[
        styles.button,
        isPrimary ? styles.buttonPrimary : styles.buttonSecondary,
        (disabled || loading) && styles.buttonDisabled,
        style,
      ]}>
      {loading ? (
        <ActivityIndicator color={isPrimary ? colors.background : colors.gold} />
      ) : (
        <Text
          style={[
            styles.buttonText,
            isPrimary ? styles.buttonTextPrimary : styles.buttonTextSecondary,
          ]}>
          {title}
        </Text>
      )}
    </TouchableOpacity>
  );
};

const PILL_COLORS = {
  good: colors.status_green,
  warn: colors.gold,
  bad: colors.status_red,
  neutral: colors.textSecondary,
};

export const Pill = ({label, tone = 'neutral'}) => (
  <View style={[styles.pill, {borderColor: PILL_COLORS[tone]}]}>
    <Text style={[styles.pillText, {color: PILL_COLORS[tone]}]}>{label}</Text>
  </View>
);

export const Banner = ({title, text, actionTitle, onAction, tone = 'warn'}) => (
  <View style={[styles.banner, {borderColor: PILL_COLORS[tone]}]}>
    <Text style={[styles.bannerTitle, {color: PILL_COLORS[tone]}]}>{title}</Text>
    {!!text && <Text style={styles.bannerText}>{text}</Text>}
    {!!actionTitle && (
      <Button title={actionTitle} onPress={onAction} style={styles.bannerButton} />
    )}
  </View>
);

export const LoadingState = ({text = 'Loading…'}) => (
  <View style={styles.center}>
    <ActivityIndicator size="large" color={colors.gold} />
    <Text style={styles.muted}>{text}</Text>
  </View>
);

export const ErrorState = ({message, onRetry}) => (
  <View style={styles.center}>
    <Text style={styles.errorText}>
      {message || 'Something went wrong. Please try again.'}
    </Text>
    {onRetry && (
      <Button title="Try again" variant="secondary" onPress={onRetry} />
    )}
  </View>
);

export const EmptyState = ({title, text}) => (
  <View style={styles.center}>
    <Text style={styles.emptyTitle}>{title}</Text>
    {!!text && <Text style={styles.muted}>{text}</Text>}
  </View>
);

export const uiStyles = StyleSheet.create({
  screen: {flex: 1, backgroundColor: colors.background},
  content: {padding: spacing.md, paddingBottom: spacing.xl * 2},
  title: {
    fontSize: fontSize.heading_2,
    fontWeight: '700',
    color: colors.text_color_1,
  },
  text: {fontSize: fontSize.paragraph_2, color: colors.text_color_1},
  muted: {fontSize: fontSize.paragraph_3, color: colors.textSecondary},
  gold: {color: colors.gold},
});

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.secondary,
    borderRadius: 14,
    padding: spacing.md,
    marginBottom: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  cardHighlighted: {borderColor: colors.gold},
  sectionTitle: {
    fontSize: fontSize.paragraph_1,
    fontWeight: '700',
    color: colors.gold,
    marginBottom: spacing.sm,
    marginTop: spacing.sm,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    paddingVertical: spacing.xs,
  },
  rowLabel: {
    flex: 1,
    fontSize: fontSize.paragraph_2,
    color: colors.textSecondary,
    marginRight: spacing.sm,
  },
  rowValue: {
    fontSize: fontSize.paragraph_2,
    color: colors.text_color_1,
    textAlign: 'right',
    flexShrink: 1,
  },
  strong: {fontWeight: '700', color: colors.text_color_1},
  button: {
    minHeight: 48,
    borderRadius: 12,
    paddingHorizontal: spacing.md,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: spacing.sm,
  },
  buttonPrimary: {backgroundColor: colors.gold},
  buttonSecondary: {
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderColor: colors.gold,
  },
  buttonDisabled: {opacity: 0.5},
  buttonText: {fontSize: fontSize.paragraph_2, fontWeight: '700'},
  buttonTextPrimary: {color: colors.background},
  buttonTextSecondary: {color: colors.gold},
  pill: {
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    alignSelf: 'flex-start',
  },
  pillText: {fontSize: fontSize.paragraph_3, fontWeight: '600'},
  banner: {
    borderWidth: 1,
    borderRadius: 14,
    padding: spacing.md,
    marginBottom: spacing.md,
    backgroundColor: colors.surface,
  },
  bannerTitle: {fontSize: fontSize.paragraph_1, fontWeight: '700'},
  bannerText: {
    fontSize: fontSize.paragraph_2,
    color: colors.text_color_1,
    marginTop: spacing.xs,
  },
  bannerButton: {marginTop: spacing.md},
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xl,
    gap: spacing.md,
  },
  muted: {
    fontSize: fontSize.paragraph_2,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  errorText: {
    fontSize: fontSize.paragraph_2,
    color: colors.text_color_1,
    textAlign: 'center',
  },
  emptyTitle: {
    fontSize: fontSize.paragraph_1,
    fontWeight: '700',
    color: colors.text_color_1,
    textAlign: 'center',
  },
});
