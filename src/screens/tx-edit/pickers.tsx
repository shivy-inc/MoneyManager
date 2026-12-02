import React, {useState} from 'react';
import {Pressable, View} from 'react-native';
import {BottomSheet} from '~/components/BottomSheet';
import {Icon} from '~/components/Icon';
import {IconTile} from '~/components/IconTile';
import {Text} from '~/components/Text';
import {useTheme} from '~/layout/ThemeProvider';
import {
  calendarGrid,
  monthKey,
  monthLabel,
  shiftMonth,
  todayLocal,
  weekdayLabels,
} from '~/domain';
import type {Account, Category} from '~/db/schema';

export function CategorySheet({
  visible,
  type,
  categories,
  selectedId,
  excludeId,
  onClose,
  onSelect,
  allowNone,
  topLevelOnly,
}: {
  visible: boolean;
  type: 'expense' | 'income';
  categories: Category[];
  selectedId: number | null;
  excludeId?: number | null;
  onClose: () => void;
  onSelect: (id: number | null) => void;
  allowNone?: boolean;
  /** Only list top-level categories (used when choosing a parent). */
  topLevelOnly?: boolean;
}): React.JSX.Element {
  const t = useTheme();
  const parents = categories.filter(
    c => c.type === type && !c.parentId && c.id !== excludeId,
  );
  const row = (c: Category, indent: boolean) => {
    const on = c.id === selectedId;
    return (
      <Pressable
        key={c.id}
        accessibilityRole="button"
        accessibilityState={{selected: on}}
        onPress={() => onSelect(c.id)}
        style={{
          minHeight: 48,
          flexDirection: 'row',
          alignItems: 'center',
          gap: 12,
          paddingLeft: indent ? 56 : 16,
          paddingRight: 16,
          backgroundColor: on ? t.colors.tealSoft : 'transparent',
        }}>
        {!indent ? (
          <IconTile
            icon={c.icon ?? 'spark'}
            color={c.color ?? t.colors.teal}
            size={32}
          />
        ) : null}
        <Text variant={indent ? 'callout' : 'bodyStrong'} style={{flex: 1}}>
          {c.name}
        </Text>
        {on ? (
          <Icon
            name="check"
            size={18}
            color={t.colors.tealText}
            strokeWidth={2.5}
          />
        ) : null}
      </Pressable>
    );
  };
  return (
    <BottomSheet visible={visible} title="Category" onClose={onClose}>
      {allowNone ? (
        <Pressable
          accessibilityRole="button"
          onPress={() => onSelect(null)}
          style={{
            minHeight: 48,
            justifyContent: 'center',
            paddingHorizontal: 16,
          }}>
          <Text variant="body">None (top level)</Text>
        </Pressable>
      ) : null}
      {parents.map(p => (
        <View key={p.id}>
          {row(p, false)}
          {(topLevelOnly ? [] : categories)
            .filter(c => c.parentId === p.id && c.id !== excludeId)
            .map(c => row(c, true))}
        </View>
      ))}
    </BottomSheet>
  );
}

export function AccountSheet({
  visible,
  title,
  accounts,
  selectedId,
  onClose,
  onSelect,
}: {
  visible: boolean;
  title: string;
  accounts: Account[];
  selectedId: number | null;
  onClose: () => void;
  onSelect: (id: number) => void;
}): React.JSX.Element {
  const t = useTheme();
  return (
    <BottomSheet visible={visible} title={title} onClose={onClose}>
      {accounts.map(a => (
        <Pressable
          key={a.id}
          accessibilityRole="button"
          accessibilityState={{selected: a.id === selectedId}}
          onPress={() => onSelect(a.id)}
          style={{
            minHeight: 52,
            flexDirection: 'row',
            alignItems: 'center',
            gap: 12,
            paddingHorizontal: 16,
            backgroundColor:
              a.id === selectedId ? t.colors.tealSoft : 'transparent',
          }}>
          <IconTile icon="wallet" color={a.color ?? t.colors.teal} size={32} />
          <Text variant="bodyStrong" style={{flex: 1}}>
            {a.name}
          </Text>
          {a.id === selectedId ? (
            <Icon
              name="check"
              size={18}
              color={t.colors.tealText}
              strokeWidth={2.5}
            />
          ) : null}
        </Pressable>
      ))}
    </BottomSheet>
  );
}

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
