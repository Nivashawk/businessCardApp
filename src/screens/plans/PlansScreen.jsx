// "My plan": the current plan, renewal state, usage, and every plan to choose.
import React, {useCallback} from 'react';
import {View, Text, ScrollView, RefreshControl, Alert, StyleSheet} from 'react-native';
import {useFocusEffect} from '@react-navigation/native';
import Toast from 'react-native-toast-message';

import {
  useGetPlansQuery,
  useGetMySubscriptionQuery,
  useSetNextPlanMutation,
} from '../../api/thumpsApi';
import {
  Card,
  Row,
  Button,
  Pill,
  Banner,
  SectionTitle,
  LoadingState,
  ErrorState,
  uiStyles,
} from '../../components/account/ui';
import {ACCOUNT_SCREENS} from '../../navigation/navigationRef';
import {formatMoney, formatDate} from '../../utils/format';
import {openInBrowser} from '../../utils/openWebsite';
import {colors} from '../../theme/colors';
import {spacing} from '../../theme/spacing';
import {
  PLAN_ACTIONS,
  FEATURE_LABELS,
  LIMIT_LABELS,
  formatLimit,
  isPaidSubscription,
  planOffer,
  statusInfo,
} from './planLogic';

const CurrentPlan = ({sub, onRenew}) => {
  const {label, tone} = statusInfo(sub);
  const paid = isPaidSubscription(sub);
  const planName = sub?.plan?.name || 'Free';
  const needsRenewal = sub?.status === 'grace' || !!sub?.renewal;

  return (
    <>
      {needsRenewal && (
        <Banner
          title={sub.status === 'grace' ? 'Your plan has ended' : 'Renewal is due'}
          text={
            sub.status === 'grace'
              ? `${planName} keeps working until ${formatDate(sub.grace_until)}. Renew now to keep its features.`
              : `Your ${planName} plan ends on ${formatDate(sub.end_date)}.`
          }
          actionTitle="Renew now"
          onAction={onRenew}
        />
      )}

      <Card highlighted>
        <View style={styles.headerRow}>
          <Text style={uiStyles.title}>{planName}</Text>
          <Pill label={label} tone={tone} />
        </View>
        {paid && (
          <>
            <Row label="Started" value={formatDate(sub.start_date)} />
            <Row label="Ends" value={formatDate(sub.end_date)} />
            {sub.days_left != null && (
              <Row label="Days left" value={String(Math.max(0, sub.days_left))} />
            )}
          </>
        )}
        {(sub?.upcoming || []).map(u => (
          <Row
            key={`${u.plan}-${u.start_date}`}
            label="Already paid next"
            value={`${u.plan} · ${formatDate(u.start_date)} – ${formatDate(u.end_date)}`}
          />
        ))}
        {Object.keys(LIMIT_LABELS).map(key =>
          sub?.limits && key in sub.limits ? (
            <Row
              key={key}
              label={LIMIT_LABELS[key]}
              value={`${sub.usage?.[key] ?? 0} of ${formatLimit(sub.limits[key])}`}
            />
          ) : null,
        )}
        <Text style={[uiStyles.muted, styles.note]}>
          Plans are renewed manually. We'll remind you before your plan ends.
        </Text>
      </Card>
    </>
  );
};

const PlanCard = ({plan, sub, onAction, busy}) => {
  const offer = planOffer(plan, sub);
  const isCurrent = (sub?.plan?.code || 'free') === plan.code;
  const features = Object.entries(plan.features || {});

  return (
    <Card highlighted={isCurrent}>
      <View style={styles.headerRow}>
        <Text style={uiStyles.title}>{plan.name}</Text>
        {isCurrent && <Pill label="Current" tone="good" />}
      </View>

      {plan.is_free ? (
        <Text style={[uiStyles.text, styles.price]}>Free</Text>
      ) : (
        <>
          <Text style={[uiStyles.text, styles.price]}>
            {formatMoney(plan.price, plan.currency)} + GST / year
          </Text>
          <Text style={uiStyles.muted}>
            {formatMoney(plan.price_with_gst, plan.currency)} with GST
            {plan.price_per_month ? ` · about ${formatMoney(plan.price_per_month, plan.currency)} a month` : ''}
          </Text>
        </>
      )}
      {!!plan.description && (
        <Text style={[uiStyles.muted, styles.note]}>{plan.description}</Text>
      )}

      <View style={styles.list}>
        {Object.entries(plan.limits || {}).map(([key, value]) => (
          <Text key={key} style={uiStyles.text}>
            • {LIMIT_LABELS[key] || key}: {formatLimit(value)}
          </Text>
        ))}
        {features.map(([key, on]) => (
          <Text
            key={key}
            style={[uiStyles.text, !on && styles.featureOff]}
            accessibilityLabel={`${FEATURE_LABELS[key] || key}: ${on ? 'included' : 'not included'}`}>
            {on ? '✓' : '✕'} {FEATURE_LABELS[key] || key}
          </Text>
        ))}
      </View>

      {!!offer.note && <Text style={[uiStyles.muted, styles.note]}>{offer.note}</Text>}
      {!!offer.label && (
        <Button
          title={offer.label}
          variant={
            offer.action === PLAN_ACTIONS.BUY || offer.action === PLAN_ACTIONS.UPGRADE
              ? 'primary'
              : 'secondary'
          }
          loading={busy === plan.code}
          disabled={!!busy && busy !== plan.code}
          onPress={() => onAction(plan, offer)}
        />
      )}
    </Card>
  );
};

export default function PlansScreen({navigation}) {
  const plansQuery = useGetPlansQuery();
  const subQuery = useGetMySubscriptionQuery();
  const [setNextPlan, nextPlanState] = useSetNextPlanMutation();
  const busy = nextPlanState.isLoading ? nextPlanState.originalArgs : null;

  // Re-read the plan whenever the screen comes back into view.
  useFocusEffect(
    useCallback(() => {
      subQuery.refetch();
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []),
  );

  const sub = subQuery.data;
  const plans = (plansQuery.data || []).slice().sort((a, b) => a.level - b.level);

  const goToCheckout = planCode =>
    navigation.navigate(ACCOUNT_SCREENS.PLAN_CHECKOUT, {planCode});

  const changeNextPlan = async planCode => {
    try {
      const {message} = await setNextPlan(planCode).unwrap();
      Toast.show({type: 'success', text1: 'Plan updated', text2: message});
    } catch (e) {
      if (e?.errorCode === 'use_upgrade') {
        goToCheckout(planCode);
        return;
      }
      Toast.show({type: 'error', text1: 'Plan', text2: e?.message});
    }
  };

  const onRenew = async () => {
    if (sub?.renewal?.url) {
      try {
        await openInBrowser(sub.renewal.url);
      } catch (e) {
        Toast.show({type: 'error', text1: 'Renew', text2: e?.message});
      }
      return;
    }
    goToCheckout(sub?.plan?.code);
  };

  const onAction = (plan, offer) => {
    switch (offer.action) {
      case PLAN_ACTIONS.BUY:
      case PLAN_ACTIONS.UPGRADE:
      case PLAN_ACTIONS.RENEW:
        goToCheckout(plan.code);
        break;
      case PLAN_ACTIONS.UNDO_CHANGE:
        changeNextPlan(plan.code);
        break;
      case PLAN_ACTIONS.DOWNGRADE:
        Alert.alert(
          `Switch to ${plan.name}?`,
          `You keep ${sub?.plan?.name} until ${formatDate(sub?.end_date)}. Your next period will be on ${plan.name}.`,
          [
            {text: 'Cancel', style: 'cancel'},
            {text: 'Switch', onPress: () => changeNextPlan(plan.code)},
          ],
        );
        break;
      case PLAN_ACTIONS.DO_NOT_RENEW:
        Alert.alert(
          "Don't renew?",
          `You keep ${sub?.plan?.name} until ${formatDate(sub?.end_date)}. After that your account moves to Free. Nothing is deleted.`,
          [
            {text: 'Cancel', style: 'cancel'},
            {text: "Don't renew", style: 'destructive', onPress: () => changeNextPlan('free')},
          ],
        );
        break;
      default:
        break;
    }
  };

  if ((plansQuery.isLoading || subQuery.isLoading) && !sub) {
    return (
      <View style={uiStyles.screen}>
        <LoadingState text="Loading your plan…" />
      </View>
    );
  }

  if (plansQuery.error || subQuery.error) {
    return (
      <View style={uiStyles.screen}>
        <ErrorState
          message={(subQuery.error || plansQuery.error)?.message}
          onRetry={() => {
            plansQuery.refetch();
            subQuery.refetch();
          }}
        />
      </View>
    );
  }

  return (
    <ScrollView
      style={uiStyles.screen}
      contentContainerStyle={uiStyles.content}
      refreshControl={
        <RefreshControl
          refreshing={subQuery.isFetching || plansQuery.isFetching}
          onRefresh={() => {
            plansQuery.refetch();
            subQuery.refetch();
          }}
          tintColor={colors.gold}
        />
      }>
      <SectionTitle>Your plan</SectionTitle>
      <CurrentPlan sub={sub} onRenew={onRenew} />

      <SectionTitle>All plans</SectionTitle>
      {plans.map(plan => (
        <PlanCard
          key={plan.code}
          plan={plan}
          sub={sub}
          onAction={onAction}
          busy={busy}
        />
      ))}
      <Text style={[uiStyles.muted, styles.note]}>
        Prices exclude 18% GST. You pay on the Thumps website.
      </Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  price: {fontWeight: '700', color: colors.gold},
  list: {marginTop: spacing.sm, gap: 2},
  featureOff: {color: colors.textSecondary, textDecorationLine: 'line-through'},
  note: {marginTop: spacing.sm, textAlign: 'left'},
});
