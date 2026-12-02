import React, {useEffect, useState} from 'react';
import {Pressable, View} from 'react-native';
import {BottomSheet} from '~/components/BottomSheet';
import {Button} from '~/components/Button';
import {Text} from '~/components/Text';
import {useTheme} from '~/layout/ThemeProvider';

const pad = (n: number) => String(n).padStart(2, '0');

/** Hour/minute stepper (no date-picker dependency). */
export function ReminderSheet({
  visible,
  time,
  onClose,
  onSave,
}: {
  visible: boolean;
  time: string | null;
  onClose: () => void;
  onSave: (time: string | null) => void;
}): React.JSX.Element {
  const t = useTheme();
  const [h, setH] = useState(20);
  const [m, setM] = useState(0);
  useEffect(() => {
    if (visible) {
      const [hh, mm] = (time ?? '20:00').split(':').map(Number);
      setH(hh);
      setM(mm);
    }
  }, [visible, time]);
  const step = (
    label: string,
    value: string,
    up: () => void,
    down: () => void,
  ) => (
    <View style={{alignItems: 'center', gap: 8}}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${label} up`}
        onPress={up}
        style={btn(t.colors.surface2)}>
        <Text variant="headline">+</Text>
      </Pressable>
      <Text variant="display" accessibilityLabel={`${label} ${value}`}>
        {value}
      </Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${label} down`}
        onPress={down}
        style={btn(t.colors.surface2)}>
        <Text variant="headline">−</Text>
      </Pressable>
    </View>
  );
  return (
    <BottomSheet
      visible={visible}
      title="Daily reminder"
      onClose={onClose}
      scroll={false}>
      <View style={{padding: 16, gap: 16}}>
        <View
          style={{
            flexDirection: 'row',
            justifyContent: 'center',
            alignItems: 'center',
            gap: 16,
          }}>
          {step(
            'Hour',
            pad(h),
            () => setH((h + 1) % 24),
            () => setH((h + 23) % 24),
          )}
          <Text variant="display">:</Text>
          {step(
            'Minute',
            pad(m),
            () => setM((m + 5) % 60),
            () => setM((m + 55) % 60),
          )}
        </View>
        <Button
          label="Save reminder"
          onPress={() => onSave(`${pad(h)}:${pad(m)}`)}
        />
        {time ? (
          <Button
            label="Turn off"
            kind="secondary"
            onPress={() => onSave(null)}
          />
        ) : null}
      </View>
    </BottomSheet>
  );
}

const btn = (bg: string) => ({
  width: 52,
  height: 44,
  borderRadius: 10,
  backgroundColor: bg,
  alignItems: 'center' as const,
  justifyContent: 'center' as const,
});
