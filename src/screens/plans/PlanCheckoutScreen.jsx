// Shows what buying a plan now costs (/api/subscription/quote), then opens the
// website checkout (/api/subscription/subscribe) in the system browser (§3.2).
import React from 'react';
import {View, Text, ScrollView, StyleSheet} from 'react-native';
import Toast from 'react-native-toast-message';

import {
  useGetQuoteQuery,
  useSubscribeMutation,
  useGetProfileCompletionQuery,
} from '../../api/thumpsApi';
import {
  Card,
  Row,
  Button,
  Banner,
  LoadingState,
  ErrorState,
  uiStyles,
} from '../../components/account/ui';
import {formatMoney, formatDate, capitalize} from '../../utils/format';
import {openInBrowser} from '../../utils/openWebsite';
import {spacing} from '../../theme/spacing';
import {QUOTE_ACTION_TEXT} from './planLogic';
import {PROFILE_SCREENS} from '../profile/profileScreens';
import {
  isPhoneAuthAvailable,
  isTestVerificationAllowed,
} from '../../services/phoneAuth';

const ACTION_TITLES = {new: 'New plan', renew: 'Renewal', upgrade: 'Upgrade'};

export default function PlanCheckoutScreen({route, navigation}) {
  const planCode = route.params?.planCode;
  const quoteQuery = useGetQuoteQuery(planCode, {skip: !planCode});
  const completion = useGetProfileCompletionQuery();
  const [subscribe, subscribeState] = useSubscribeMutation();

  const quote = quoteQuery.data;
  const mobileVerified = completion.data?.mobile_verified;
  const canVerifyInApp = isPhoneAuthAvailable() || isTestVerificationAllowed();

  const onPay = async () => {
    try {
      // The link works once and only for `expires_in` seconds: open at once.
      const data = await subscribe(planCode).unwrap();
      await openInBrowser(data?.url);
    } catch (e) {
      const text =
        e?.errorCode === 'no_website_account'
          ? 'This account has no website login. Please contact support.'
          : e?.message;
      Toast.show({type: 'error', text1: 'Checkout', text2: text});
    }
  };

  if (!planCode) {
    return (
      <View style={uiStyles.screen}>
        <ErrorState message="Choose a plan first." onRetry={() => navigation.goBack()} />
      </View>
    );
  }

  if (quoteQuery.isLoading) {
    return (
      <View style={uiStyles.screen}>
        <LoadingState text="Working out the price…" />
      </View>
    );
  }

  if (quoteQuery.error) {
    return (
      <View style={uiStyles.screen}>
        <ErrorState message={quoteQuery.error.message} onRetry={quoteQuery.refetch} />
      </View>
    );
  }

  return (
    <ScrollView style={uiStyles.screen} contentContainerStyle={uiStyles.content}>
      <Card highlighted>
        <Text style={uiStyles.title}>
          {ACTION_TITLES[quote.action] || 'Plan'}: {capitalize(quote.plan_code)}
        </Text>
        <Text style={[uiStyles.muted, styles.explain]}>
          {QUOTE_ACTION_TEXT[quote.action] || ''}
        </Text>

        <Row
          label="Period"
          value={`${formatDate(quote.period_start)} – ${formatDate(quote.period_end)}`}
        />
        <Row label="Price" value={formatMoney(quote.amount, quote.currency)} />
        <Row label="GST (18%)" value={formatMoney(quote.gst_amount, quote.currency)} />
        <Row
          strong
          label="Total"
          value={formatMoney(quote.amount_with_gst, quote.currency)}
        />
      </Card>

      {mobileVerified === false && (
        <Banner
          title="Mobile number not verified"
          text="A verified mobile is needed to pay. Verify it now, or the website will ask you before you pay."
          actionTitle={canVerifyInApp ? 'Verify mobile' : undefined}
          onAction={() =>
            navigation.navigate('Profile', {
              screen: PROFILE_SCREENS.VERIFY_MOBILE,
              params: {returnTo: 'checkout'},
            })
          }
        />
      )}

      <Text style={[uiStyles.muted, styles.explain]}>
        You pay on the Thumps website. You can use your points there. When you're
        done, you'll come back to the app.
      </Text>

      <Button
        title={`Pay ${formatMoney(quote.amount_with_gst, quote.currency)} on the website`}
        onPress={onPay}
        loading={subscribeState.isLoading}
      />
      <Button title="Cancel" variant="secondary" onPress={() => navigation.goBack()} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  explain: {marginVertical: spacing.sm},
});
