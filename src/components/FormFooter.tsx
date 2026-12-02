import React from 'react';
import {Pressable, View} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {Button} from './Button';
import {Icon} from './Icon';
import {useTheme} from '~/layout/ThemeProvider';

/** Bottom bar of a form: optional delete (trash), Cancel and the primary action. */
export function FormFooter({
  onDelete,
  deleteLabel = 'Delete',
  onCancel,
  submitLabel,
  onSubmit,
  wideSubmit,
}: {
  onDelete?: () => void;
  deleteLabel?: string;
  onCancel: () => void;
  submitLabel: string;
  onSubmit: () => void;
  /** Primary button takes twice the width of Cancel. */
  wideSubmit?: boolean;
}): React.JSX.Element {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <View
      style={{
        flexDirection: 'row',
        gap: 10,
        padding: 16,
        paddingBottom: insets.bottom + 12,
        borderTopWidth: 1,
        borderTopColor: t.colors.line,
      }}>
      {onDelete ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={deleteLabel}
          onPress={onDelete}
          style={{
            width: 52,
            borderRadius: t.radii.md,
            backgroundColor: t.colors.redSoft,
            alignItems: 'center',
            justifyContent: 'center',
          }}>
          <Icon name="trash" size={20} color={t.colors.redText} />
        </Pressable>
      ) : null}
      <Button
        label="Cancel"
        kind="secondary"
        onPress={onCancel}
        style={{flex: 1}}
      />
      <Button
        label={submitLabel}
        onPress={onSubmit}
        style={{flex: wideSubmit ? 2 : 1}}
      />
    </View>
  );
}
