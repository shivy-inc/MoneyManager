import React, {useState} from 'react';
import {Pressable, View} from 'react-native';
import {BottomSheet} from '../BottomSheet';
import {Icon} from '../Icon';
import {Text} from '../Text';
import {useTheme} from '~/layout/ThemeProvider';
import {
  calendarGrid,
  monthKey,
  monthLabel,
  shiftMonth,
  todayLocal,
  weekdayLabels,
} from '~/domain';

export function DateSheet({
  visible,
  day,
  weekStartDay,
  onClose,
  onSelect,
}: {
  visible: boolean;
  day: string;
  weekStartDay: number;
  onClose: () => void;
  onSelect: (day: string) => void;
}): React.JSX.Element {
  const t = useTheme();
  const [month, setMonth] = useState(monthKey(day));
  React.useEffect(() => {
    if (visible) {
      setMonth(monthKey(day));
    }
  }, [visible, day]);
  const grid = calendarGrid(month, weekStartDay);
  const today = todayLocal();
  return (
    <BottomSheet
      visible={visible}
      title="Date"
      onClose={onClose}
      scroll={false}>
      <View style={{paddingHorizontal: 12, paddingBottom: 12}}>
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Previous month"
            onPress={() => setMonth(shiftMonth(month, -1))}
            style={{
              width: 44,
              height: 44,
              alignItems: 'center',
              justifyContent: 'center',
            }}>
            <Icon
              name="chevL"
              size={20}
              color={t.colors.ink2}
              strokeWidth={2.25}
            />
          </Pressable>
          <Text variant="bodyStrong">{monthLabel(month)}</Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Next month"
            onPress={() => setMonth(shiftMonth(month, 1))}
            style={{
              width: 44,
              height: 44,
              alignItems: 'center',
              justifyContent: 'center',
            }}>
            <Icon
              name="chevR"
              size={20}
              color={t.colors.ink2}
              strokeWidth={2.25}
            />
          </Pressable>
        </View>
        <View style={{flexDirection: 'row'}}>
          {weekdayLabels(weekStartDay).map(l => (
            <Text
              key={l}
              variant="micro"
              color="ink2"
              style={{flex: 1, textAlign: 'center'}}>
              {l}
            </Text>
          ))}
        </View>
        {grid.map((r, i) => (
          <View key={i} style={{flexDirection: 'row'}}>
            {r.map(c => {
              const on = c.day === day;
              return (
                <Pressable
                  key={c.day}
                  accessibilityRole="button"
                  accessibilityLabel={c.day}
                  accessibilityState={{selected: on}}
                  onPress={() => onSelect(c.day)}
                  style={{
                    flex: 1,
                    height: 44,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}>
                  <View
                    style={{
                      width: 38,
                      height: 38,
                      borderRadius: 19,
                      alignItems: 'center',
                      justifyContent: 'center',
                      backgroundColor: on
                        ? t.colors.primary
                        : c.day === today
                        ? t.colors.tealSoft
                        : 'transparent',
                      opacity: c.inMonth ? 1 : 0.35,
                    }}>
                    <Text variant="callout" color={on ? 'onPrimary' : 'ink'}>
                      {Number(c.day.slice(8))}
                    </Text>
                  </View>
                </Pressable>
              );
            })}
          </View>
        ))}
        <Pressable
          accessibilityRole="button"
          onPress={() => onSelect(today)}
          style={{
            minHeight: 44,
            alignItems: 'center',
            justifyContent: 'center',
          }}>
          <Text variant="bodyStrong" color="tealText">
            Today
          </Text>
        </Pressable>
      </View>
    </BottomSheet>
  );
}
