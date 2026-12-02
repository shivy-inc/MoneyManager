import React from 'react';
import {Pressable, Switch, View} from 'react-native';
import {Icon} from '~/components/Icon';
import {Text} from '~/components/Text';
import {useTheme} from '~/layout/ThemeProvider';
import {longDayLabel} from '~/domain';

/** Date field, with the Repeat switch beside it when `showRepeat`. */
export function DateRepeatRow({
  day,
  onPressDate,
  showRepeat,
  repeat,
  onRepeat,
}: {
  day: string;
  onPressDate: () => void;
  showRepeat: boolean;
  repeat: boolean;
  onRepeat: (on: boolean) => void;
}): React.JSX.Element {
  const t = useTheme();
  const box = {
    minHeight: 48,
    backgroundColor: t.colors.surface,
    borderWidth: 1,
    borderColor: t.colors.line,
    borderRadius: t.radii.md,
    paddingHorizontal: 12,
  } as const;
  return (
    <View style={{flexDirection: 'row', gap: 10, alignItems: 'flex-end'}}>
      <View style={{flex: 1, gap: 6}}>
        <Text variant="caption" color="ink2">
          Date
        </Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Date: ${longDayLabel(day)}`}
          onPress={onPressDate}
          style={{...box, flexDirection: 'row', alignItems: 'center', gap: 8}}>
          <Icon name="cal" size={18} color={t.colors.ink2} />
          <Text variant="body" numberOfLines={1} style={{flex: 1}}>
            {longDayLabel(day)}
          </Text>
        </Pressable>
      </View>
      {showRepeat ? (
        <View style={{gap: 6, alignItems: 'center'}}>
          <Text variant="caption" color="ink2">
            Repeat
          </Text>
          <View style={{...box, justifyContent: 'center'}}>
            <Switch
              accessibilityLabel="Repeat"
              value={repeat}
              onValueChange={onRepeat}
              trackColor={{true: t.colors.primary, false: t.colors.line}}
            />
          </View>
        </View>
      ) : null}
    </View>
  );
}
