// Up to 5 images or PDFs (5 MB each) for a ticket or a reply.
import React from 'react';
import {View, Text, TouchableOpacity, StyleSheet} from 'react-native';
import Toast from 'react-native-toast-message';

import {
  pickImages,
  pickDocuments,
  isDocumentPickerAvailable,
  isPickerCancel,
} from '../../services/filePicker';
import {colors} from '../../theme/colors';
import {spacing} from '../../theme/spacing';
import {fontSize} from '../../theme/typography';
import {addFiles, MAX_FILES} from './supportLogic';
import {formatFileSize} from '../event/eventLogic';

export default function AttachmentPicker({files, onChange, disabled}) {
  const add = async picker => {
    try {
      const picked = await picker();
      const {files: next, problems} = addFiles(files, picked);
      onChange(next);
      if (problems.length) {
        Toast.show({type: 'error', text1: 'Attachments', text2: problems.join(' ')});
      }
    } catch (e) {
      if (!isPickerCancel(e)) {
        Toast.show({type: 'error', text1: 'Attachments', text2: e?.message});
      }
    }
  };

  const full = files.length >= MAX_FILES;

  return (
    <View>
      {files.map((f, i) => (
        <View key={`${f.filename}-${i}`} style={styles.chip}>
          <Text style={styles.chipText} numberOfLines={1}>
            📎 {f.filename}
            {f.size ? ` · ${formatFileSize(f.size)}` : ''}
          </Text>
          <TouchableOpacity
            onPress={() => onChange(files.filter((_, j) => j !== i))}
            accessibilityRole="button"
            accessibilityLabel={`Remove ${f.filename}`}
            hitSlop={8}>
            <Text style={styles.remove}>✕</Text>
          </TouchableOpacity>
        </View>
      ))}
      {!full && (
        <View style={styles.row}>
          <TouchableOpacity
            onPress={() => add(pickImages)}
            disabled={disabled}
            accessibilityRole="button">
            <Text style={styles.link}>+ Add screenshot</Text>
          </TouchableOpacity>
          {isDocumentPickerAvailable() && (
            <TouchableOpacity
              onPress={() => add(pickDocuments)}
              disabled={disabled}
              accessibilityRole="button">
              <Text style={styles.link}>+ Add PDF</Text>
            </TouchableOpacity>
          )}
        </View>
      )}
      <Text style={styles.hint}>Images or PDFs, up to {MAX_FILES} files, 5 MB each.</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: 8,
    paddingHorizontal: spacing.sm,
    paddingVertical: 6,
    marginBottom: spacing.xs,
    gap: spacing.sm,
  },
  chipText: {flex: 1, color: colors.text_color_1, fontSize: fontSize.paragraph_3},
  remove: {color: colors.status_red, fontWeight: '700'},
  row: {flexDirection: 'row', gap: spacing.lg},
  link: {color: colors.gold, fontWeight: '700', fontSize: fontSize.paragraph_2, paddingVertical: spacing.xs},
  hint: {color: colors.textSecondary, fontSize: fontSize.paragraph_3},
});
