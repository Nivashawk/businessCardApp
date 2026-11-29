// "My NFC cards": cards, orders not shipped yet, and buying a card (§3.4).
import React, {useCallback, useState} from 'react';
import {View, Text, ScrollView, TouchableOpacity, RefreshControl, StyleSheet} from 'react-native';
import {useFocusEffect} from '@react-navigation/native';
import Toast from 'react-native-toast-message';

import {
  useGetNfcCardsQuery,
  useGetShopProductsQuery,
  useGetWebLoginLinkMutation,
} from '../../api/thumpsApi';
import {
  Card,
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
import {formatMoney, formatDate} from '../../utils/format';
import {colors} from '../../theme/colors';
import {spacing} from '../../theme/spacing';
import {fontSize} from '../../theme/typography';
import {cardStateInfo, DESIGN_LABELS, needsActivation, tapWarning} from './nfcLogic';
import {NFC_SCREENS} from './nfcScreens';

const CardItem = ({card, onPress}) => {
  const state = cardStateInfo(card.state);
  const warning = tapWarning(card);
  return (
    <TouchableOpacity
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${DESIGN_LABELS[card.design] || 'Card'} ${card.serial}, ${state.label}`}>
      <Card highlighted={card.state === 'active'}>
        <View style={styles.header}>
          <Text style={styles.title}>{DESIGN_LABELS[card.design] || 'NFC card'}</Text>
          <Pill label={state.label} tone={state.tone} />
        </View>
        <Text style={uiStyles.muted}>{card.serial}</Text>
        {card.state === 'active' && (
          <Text style={[uiStyles.text, styles.gapTop]}>
            Opens: {(card.businesses || []).map(b => b.name).join(', ') || 'nothing yet'}
          </Text>
        )}
        {card.state === 'shipped' && (
          <Text style={[uiStyles.muted, styles.gapTop]}>
            Shipped {formatDate(card.shipped_at)}
            {card.tracking_number ? ` · tracking ${card.tracking_number}` : ''}
          </Text>
        )}
        {needsActivation(card) && (
          <Text style={[styles.action, styles.gapTop]}>Activate this card ›</Text>
        )}
        {!!warning && <Text style={[styles.warning, styles.gapTop]}>⚠ {warning.text}</Text>}
        {card.state === 'active' && (
          <Text style={[uiStyles.muted, styles.gapTop]}>
            {card.tap_count || 0} taps
            {card.last_tap_at ? ` · last ${formatDate(card.last_tap_at)}` : ''}
          </Text>
        )}
      </Card>
    </TouchableOpacity>
  );
};

const OrderedItem = ({order}) => (
  <Card>
    <View style={styles.header}>
      <Text style={styles.title}>{DESIGN_LABELS[order.design] || 'NFC card'}</Text>
      <Pill label="Being prepared" tone="neutral" />
    </View>
    {!!order.order && <Text style={uiStyles.muted}>Order {order.order}</Text>}
    {order.design === 'custom' && (
      <Text style={[uiStyles.muted, styles.gapTop]}>
        Our designer will e-mail you a proof to approve before printing.
      </Text>
    )}
  </Card>
);

export default function MyCardsScreen({navigation}) {
  const cardsQuery = useGetNfcCardsQuery();
  const productsQuery = useGetShopProductsQuery();
  const [getWebLink] = useGetWebLoginLinkMutation();
  const [buying, setBuying] = useState(null);

  useFocusEffect(
    useCallback(() => {
      cardsQuery.refetch();
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []),
  );

  const data = cardsQuery.data;
  const products = (productsQuery.data || []).filter(p => p.kind === 'nfc_card');
  const toActivate = (data?.cards || []).filter(needsActivation);

  const buy = async productCode => {
    setBuying(productCode);
    try {
      // one-time link, valid for a short time: open it at once
      const link = await getWebLink({product_code: productCode}).unwrap();
      await openInBrowser(link?.url);
    } catch (e) {
      Toast.show({type: 'error', text1: 'NFC card', text2: e?.message});
    } finally {
      setBuying(null);
    }
  };

  if (cardsQuery.isLoading) {
    return (
      <View style={uiStyles.screen}>
        <LoadingState text="Loading your cards…" />
      </View>
    );
  }
  if (cardsQuery.error && !data) {
    return (
      <View style={uiStyles.screen}>
        <ErrorState message={cardsQuery.error.message} onRetry={cardsQuery.refetch} />
      </View>
    );
  }

  const hasAny = data.cards.length > 0 || data.ordered.length > 0;

  return (
    <ScrollView
      style={uiStyles.screen}
      contentContainerStyle={uiStyles.content}
      refreshControl={
        <RefreshControl
          refreshing={cardsQuery.isFetching}
          onRefresh={cardsQuery.refetch}
          tintColor={colors.gold}
        />
      }>
      {!hasAny && (
        <Card highlighted>
          <Text style={uiStyles.title}>Share your business with one tap</Text>
          <Text style={[uiStyles.muted, styles.gapTop]}>
            A Thumps NFC card opens your business card on any phone with a tap, or by
            scanning the QR code on the back. You choose which business it opens and can
            change it at any time.
          </Text>
        </Card>
      )}

      {toActivate.length > 0 && (
        <Banner
          title="Your card has arrived?"
          text="Activate it by tapping it on your phone or scanning the QR code on the back."
          actionTitle="Activate card"
          onAction={() =>
            navigation.navigate(NFC_SCREENS.ACTIVATE, {
              cardId: toActivate.length === 1 ? toActivate[0].id : null,
            })
          }
        />
      )}

      {data.cards.length > 0 && <SectionTitle>My cards</SectionTitle>}
      {data.cards.map(card => (
        <CardItem
          key={card.id}
          card={card}
          onPress={() => navigation.navigate(NFC_SCREENS.DETAIL, {cardId: card.id})}
        />
      ))}

      {data.ordered.length > 0 && <SectionTitle>On the way</SectionTitle>}
      {data.ordered.map((order, i) => (
        <OrderedItem key={`${order.order_id || order.order || 'o'}-${i}`} order={order} />
      ))}

      <SectionTitle>Buy a card</SectionTitle>
      {data.canBuy ? (
        <>
          {productsQuery.isLoading && <LoadingState />}
          {products.map(p => (
            <Card key={p.code}>
              <Text style={styles.title}>{p.name}</Text>
              {!!p.description && (
                <Text style={[uiStyles.muted, styles.gapTop]}>{p.description}</Text>
              )}
              <Text style={[styles.price, styles.gapTop]}>
                {formatMoney(p.price, p.currency)} + GST
              </Text>
              <Text style={uiStyles.muted}>
                {formatMoney(p.price_with_gst, p.currency)} with GST
              </Text>
              <Button
                title="Buy on the website"
                loading={buying === p.code}
                disabled={!!buying && buying !== p.code}
                onPress={() => buy(p.code)}
              />
            </Card>
          ))}
          {!productsQuery.isLoading && !products.length && (
            <Text style={uiStyles.muted}>No cards are on sale right now.</Text>
          )}
        </>
      ) : (
        <Card>
          <Text style={uiStyles.text}>NFC cards are available on paid plans.</Text>
          <Button
            title="See plans"
            onPress={() => navigation.navigate(ACCOUNT, {screen: ACCOUNT_SCREENS.PLANS})}
          />
        </Card>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.xs,
  },
  title: {fontSize: fontSize.paragraph_1, fontWeight: '700', color: colors.text_color_1},
  gapTop: {marginTop: spacing.xs},
  action: {color: colors.gold, fontWeight: '700', fontSize: fontSize.paragraph_2},
  warning: {color: colors.gold, fontSize: fontSize.paragraph_2},
  price: {color: colors.gold, fontWeight: '700', fontSize: fontSize.paragraph_1},
});
