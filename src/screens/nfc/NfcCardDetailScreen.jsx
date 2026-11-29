// One NFC card: status, delivery, which business(es) a tap opens, tap
// statistics and "report lost" (§2.11).
import React, {useEffect, useState} from 'react';
import {View, Text, ScrollView, TouchableOpacity, RefreshControl, Alert, StyleSheet} from 'react-native';
import Toast from 'react-native-toast-message';

import {
  useGetNfcCardsQuery,
  useGetMyBusinessesQuery,
  useSetNfcCardBusinessesMutation,
  useBlockNfcCardMutation,
  useGetNfcCardTapsQuery,
} from '../../api/thumpsApi';
import {
  Card,
  Row,
  Pill,
  Button,
  Banner,
  SectionTitle,
  LoadingState,
  ErrorState,
  uiStyles,
} from '../../components/account/ui';
import {ACCOUNT, ACCOUNT_SCREENS} from '../../navigation/navigationRef';
import {openInBrowser} from '../../utils/openWebsite';
import {formatDate} from '../../utils/format';
import {colors} from '../../theme/colors';
import {spacing} from '../../theme/spacing';
import {fontSize} from '../../theme/typography';
import {
  cardStateInfo,
  DESIGN_LABELS,
  needsActivation,
  tapWarning,
  toggleBusiness,
  sameIds,
  TAP_RESULT_LABELS,
} from './nfcLogic';
import {NFC_SCREENS} from './nfcScreens';

const BusinessChooser = ({card, multi, navigation}) => {
  const businessesQuery = useGetMyBusinessesQuery();
  const [save, {isLoading}] = useSetNfcCardBusinessesMutation();
  const current = (card.businesses || []).map(b => b.id);
  const [selected, setSelected] = useState(current);

  // follow the server after a save or refresh
  useEffect(() => {
    setSelected((card.businesses || []).map(b => b.id));
  }, [card.businesses]);

  const businesses = businessesQuery.data || [];

  const onSave = async () => {
    try {
      const {message} = await save({cardId: card.id, businessIds: selected}).unwrap();
      Toast.show({type: 'success', text1: 'NFC card', text2: message});
    } catch (e) {
      Toast.show({type: 'error', text1: 'NFC card', text2: e?.message});
    }
  };

  if (businessesQuery.isLoading) {
    return <LoadingState />;
  }
  if (!businesses.length) {
    return (
      <Card>
        <Text style={uiStyles.text}>Create a business card first, then choose it here.</Text>
        <Button
          title="Create a business card"
          onPress={() => navigation.navigate('CreateBusiness')}
        />
      </Card>
    );
  }

  return (
    <Card>
      <Text style={[uiStyles.muted, styles.gapBottom]}>
        {multi
          ? 'Choose one or more businesses. A tap shows a list to pick from.'
          : 'Choose the business a tap opens. Premium lets one card show several.'}
      </Text>
      {businesses.map(b => {
        const on = selected.includes(b.id);
        return (
          <TouchableOpacity
            key={b.id}
            style={styles.option}
            onPress={() => setSelected(s => toggleBusiness(s, b.id, multi))}
            accessibilityRole={multi ? 'checkbox' : 'radio'}
            accessibilityState={multi ? {checked: on} : {selected: on}}>
            <Text style={[styles.mark, on && styles.markOn]}>
              {multi ? (on ? '☑' : '☐') : on ? '◉' : '○'}
            </Text>
            <Text style={[uiStyles.text, styles.flex]}>{b.name}</Text>
            {b.is_primary === true && <Pill label="Primary" tone="neutral" />}
          </TouchableOpacity>
        );
      })}
      <Button
        title="Save"
        onPress={onSave}
        loading={isLoading}
        disabled={!selected.length || sameIds(selected, current)}
      />
    </Card>
  );
};

const TapStats = ({card}) => {
  const {data, error, isLoading} = useGetNfcCardTapsQuery(card.id, {
    refetchOnMountOrArgChange: true,
  });
  if (isLoading) {
    return <LoadingState />;
  }
  if (error) {
    // plan_feature (analytics) opens the upgrade sheet by itself
    return (
      <Card>
        <Text style={uiStyles.muted}>
          {error.errorCode === 'plan_feature'
            ? 'Tap statistics are part of plans with analytics.'
            : error.message}
        </Text>
      </Card>
    );
  }
  return (
    <Card>
      <Row strong label="Total taps" value={String(data.count)} />
      {data.taps.slice(0, 10).map((t, i) => (
        <Row
          key={`${t.at}-${i}`}
          label={formatDate(t.at)}
          value={TAP_RESULT_LABELS[t.status] || t.status}
        />
      ))}
      {data.taps.length === 0 && <Text style={uiStyles.muted}>No taps yet.</Text>}
    </Card>
  );
};

export default function NfcCardDetailScreen({route, navigation}) {
  const cardId = route.params?.cardId;
  const {data, error, isLoading, isFetching, refetch} = useGetNfcCardsQuery();
  const [block, {isLoading: blocking}] = useBlockNfcCardMutation();

  const card = data?.cards?.find(c => c.id === cardId);

  if (isLoading) {
    return (
      <View style={uiStyles.screen}>
        <LoadingState />
      </View>
    );
  }
  if (!card) {
    return (
      <View style={uiStyles.screen}>
        <ErrorState message={error?.message || 'Card not found.'} onRetry={refetch} />
      </View>
    );
  }

  const state = cardStateInfo(card.state);
  const warning = tapWarning(card);

  const reportLost = () =>
    Alert.alert(
      'Report this card lost?',
      'The card is blocked at once and taps stop working. This can’t be undone in the app; you can order a new card.',
      [
        {text: 'Cancel', style: 'cancel'},
        {
          text: 'Block card',
          style: 'destructive',
          onPress: async () => {
            try {
              const {message} = await block({cardId: card.id}).unwrap();
              Toast.show({type: 'success', text1: 'Card blocked', text2: message});
            } catch (e) {
              Toast.show({type: 'error', text1: 'NFC card', text2: e?.message});
            }
          },
        },
      ],
    );

  return (
    <ScrollView
      style={uiStyles.screen}
      contentContainerStyle={uiStyles.content}
      refreshControl={
        <RefreshControl refreshing={isFetching} onRefresh={refetch} tintColor={colors.gold} />
      }>
      <Card highlighted>
        <View style={styles.header}>
          <Text style={uiStyles.title}>{DESIGN_LABELS[card.design] || 'NFC card'}</Text>
          <Pill label={state.label} tone={state.tone} />
        </View>
        <Row label="Serial" value={card.serial} />
        {!!card.order && (
          <TouchableOpacity
            onPress={() =>
              navigation.navigate(ACCOUNT, {
                screen: ACCOUNT_SCREENS.ORDER_DETAIL,
                params: {orderId: card.order_id},
              })
            }
            accessibilityRole="button">
            <Row label="Order" value={`${card.order} ›`} />
          </TouchableOpacity>
        )}
        {!!card.shipped_at && <Row label="Shipped" value={formatDate(card.shipped_at)} />}
        {!!card.tracking_number && <Row label="Tracking" value={card.tracking_number} />}
        {!!card.delivered_at && <Row label="Delivered" value={formatDate(card.delivered_at)} />}
        {!!card.activated_at && <Row label="Activated" value={formatDate(card.activated_at)} />}
        {!!card.blocked_at && <Row label="Blocked" value={formatDate(card.blocked_at)} />}
        {!!card.tracking_url && (
          <Button
            title="Track delivery"
            variant="secondary"
            onPress={() => openInBrowser(card.tracking_url).catch(() => {})}
          />
        )}
      </Card>

      {needsActivation(card) && (
        <Banner
          title="Activate your card"
          text="Tap the card on your phone or scan the QR code on its back."
          actionTitle="Activate card"
          onAction={() => navigation.navigate(NFC_SCREENS.ACTIVATE, {cardId: card.id})}
        />
      )}

      {!!warning && (
        <Banner
          title="Taps aren't opening your business"
          text={warning.text}
          actionTitle={warning.action === 'plans' ? warning.actionTitle : undefined}
          onAction={() => navigation.navigate(ACCOUNT, {screen: ACCOUNT_SCREENS.PLANS})}
        />
      )}

      {card.state === 'blocked' && (
        <Banner
          tone="bad"
          title="This card is blocked"
          text="Taps no longer open your business. You can order a new card."
          actionTitle="Order a new card"
          onAction={() => navigation.navigate(NFC_SCREENS.MY_CARDS)}
        />
      )}

      {card.state !== 'blocked' && (
        <>
          <SectionTitle>What a tap opens</SectionTitle>
          <BusinessChooser card={card} multi={!!data.multiBusiness} navigation={navigation} />
        </>
      )}

      {card.state === 'active' && (
        <>
          <SectionTitle>Taps</SectionTitle>
          <TapStats card={card} />
        </>
      )}

      {card.state !== 'blocked' && (
        <Button title="Report lost" variant="secondary" onPress={reportLost} loading={blocking} />
      )}
      <Button
        title="Get help with this card"
        variant="secondary"
        onPress={() =>
          navigation.navigate(ACCOUNT, {
            screen: ACCOUNT_SCREENS.SUPPORT_NEW,
            params: {
              topic: 'nfc',
              subject: `Card ${card.serial}`,
              link: {type: 'nfc_card', id: card.id},
            },
          })
        }
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  gapBottom: {marginBottom: spacing.sm},
  option: {flexDirection: 'row', alignItems: 'center', minHeight: 44, gap: spacing.sm},
  mark: {fontSize: fontSize.paragraph_1, color: colors.textSecondary, width: 22},
  markOn: {color: colors.gold},
  flex: {flex: 1},
});
