// Share an event: QR code, public link and a ready-to-send text (§2.5 share).
import React from 'react';
import {Modal, View, Text, Image, Pressable, Share, StyleSheet} from 'react-native';
import Toast from 'react-native-toast-message';

import {useGetEventShareQuery} from '../../api/thumpsApi';
import {Button, LoadingState} from '../../components/account/ui';
import {openInBrowser} from '../../utils/openWebsite';
import {colors} from '../../theme/colors';
import {spacing} from '../../theme/spacing';
import {fontSize} from '../../theme/typography';

export default function EventShareSheet({eventId, visible, onClose}) {
  const {data, error, isLoading} = useGetEventShareQuery(eventId, {skip: !visible});

  const shareText = async () => {
    try {
      await Share.share({message: data?.message || data?.url, url: data?.url});
    } catch (e) {
      Toast.show({type: 'error', text1: 'Share', text2: e?.message});
    }
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose} accessibilityLabel="Close">
        <Pressable style={styles.sheet} onPress={() => {}}>
          <View style={styles.handle} />
          <Text style={styles.title} accessibilityRole="header">
            Share this event
          </Text>
          {isLoading && <LoadingState />}
          {!!error && <Text style={styles.text}>{error.message}</Text>}
          {!!data && (
            <>
              {!!data.qr_code && (
                <View style={styles.qrBox}>
                  <Image
                    source={{uri: `data:image/png;base64,${data.qr_code}`}}
                    style={styles.qr}
                    resizeMode="contain"
                    accessibilityLabel="Event QR code"
                  />
                </View>
              )}
              <Text style={styles.text}>
                People can scan this code or open the link to see the event and join it in
                the app.
              </Text>
              <Text style={styles.link} selectable>
                {data.url}
              </Text>
              <Button title="Share invitation" onPress={shareText} />
              <Button
                title="Open event page"
                variant="secondary"
                onPress={() => openInBrowser(data.url).catch(() => {})}
              />
            </>
          )}
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.6)'},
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
  title: {fontSize: fontSize.heading_2, fontWeight: '700', color: colors.gold},
  qrBox: {
    alignSelf: 'center',
    backgroundColor: '#fff',
    padding: spacing.md,
    borderRadius: 12,
    marginVertical: spacing.md,
  },
  qr: {width: 200, height: 200},
  text: {fontSize: fontSize.paragraph_2, color: colors.text_color_1, marginVertical: spacing.xs},
  link: {fontSize: fontSize.paragraph_3, color: colors.gold, marginBottom: spacing.sm},
});
