import React from 'react';
import {Pressable, ScrollView, StyleSheet, View} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {Icon} from './Icon';
import {Text} from './Text';
import {useTheme} from '~/layout/ThemeProvider';
import {
  PadKey,
  evaluateAmount,
  formatMoney,
  hasOperator,
  pressKey,
} from '~/domain';
import {currencyInfo} from '~/domain/currency';

type Cell = PadKey | 'ok' | null;
const ROWS: Cell[][] = [
  ['+', '−', '×', '÷'],
  ['7', '8', '9', '='],
  ['4', '5', '6', '.'],
  ['1', '2', '3', 'back'],
  [null, '0', null, 'ok'],
];
const LABEL: Partial<Record<PadKey, string>> = {'−': '−'};
const KEY_NAME: Partial<Record<PadKey, string>> = {
  '+': 'Plus',
  '−': 'Minus',
  '×': 'Times',
  '÷': 'Divided by',
  '=': 'Equals',
  '.': 'Decimal point',
};

/**
 * Calculator-style amount keypad shown in place of the system keyboard.
 * The amount is kept as an expression ("120+35.5"); "=" or OK works it out.
 */
export function AmountPad({
  title = 'Amount',
  value,
  onChange,
  onDone,
  onClose,
  currencies = [],
  currency,
  onCurrency,
}: {
  title?: string;
  /** Main currency first, then sub currencies; the row shows when there are 2+. */
  currencies?: string[];
  currency?: string;
  onCurrency?: (code: string) => void;
  value: string;
  onChange: (v: string) => void;
  /** OK: called with the evaluated text (expression already resolved). */
  onDone: (v: string) => void;
  onClose: () => void;
}): React.JSX.Element {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const result = hasOperator(value) ? evaluateAmount(value) : null;

  const press = (k: PadKey) => onChange(pressKey(value, k));
  const ok = () => onDone(pressKey(value, '='));

  const cell = (c: Cell, i: number) => {
    const isOk = c === 'ok';
    const side = c !== null && !isOk && !/^[0-9]$/.test(c);
    const bg = isOk
      ? t.colors.primary
      : side
      ? t.colors.surface2
      : t.colors.surface;
    return (
      <Pressable
        key={i}
        disabled={c === null}
        accessibilityRole={c === null ? undefined : 'button'}
        accessibilityLabel={
          c === null
            ? undefined
            : isOk
            ? 'Done'
            : c === 'back'
            ? 'Delete'
            : KEY_NAME[c] ?? c
        }
        onPress={() =>
          c === null ? undefined : isOk ? ok() : press(c as PadKey)
        }
        style={({pressed}) => [
          styles.key,
          {
            backgroundColor: bg,
            borderColor: t.colors.line,
            opacity: pressed ? 0.6 : 1,
          },
        ]}>
        {c === 'back' ? (
          <Icon name="backspace" size={26} color={t.colors.ink} />
        ) : c === null ? null : (
          <Text
            variant={isOk ? 'headline' : 'title'}
            color={isOk ? t.colors.onPrimary : side ? 'tealText' : 'ink'}
            style={{fontWeight: isOk ? t.fonts.semibold : t.fonts.regular}}>
            {isOk ? 'OK' : LABEL[c as PadKey] ?? c}
          </Text>
        )}
      </Pressable>
    );
  };

  return (
    <View
      style={{
        backgroundColor: t.colors.surface,
        borderTopWidth: StyleSheet.hairlineWidth,
        borderTopColor: t.colors.line,
        paddingBottom: insets.bottom,
      }}>
      <View style={styles.header}>
        <Text variant="bodyStrong" color="ink2">
          {title}
        </Text>
        <View style={{flex: 1}} />
        {result !== null ? (
          <Text
            variant="bodyStrong"
            color={result < 0 ? 'redText' : 'tealText'}
            accessibilityLabel={`Result ${formatMoney(result, {currency})}`}>
            = {formatMoney(result, {currency})}
          </Text>
        ) : null}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Close keypad"
          onPress={onClose}
          hitSlop={10}>
          <Icon
            name="close"
            size={22}
            color={t.colors.ink2}
            strokeWidth={2.25}
          />
        </Pressable>
      </View>
      {currencies.length > 1 ? (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          alwaysBounceHorizontal={false}
          contentContainerStyle={{gap: 8, paddingHorizontal: 12}}
          style={{flexGrow: 0, paddingBottom: 10}}>
          {currencies.map(code => {
            const on = code === currency;
            return (
              <Pressable
                key={code}
                accessibilityRole="button"
                accessibilityState={{selected: on}}
                accessibilityLabel={currencyInfo(code).name}
                onPress={() => onCurrency?.(code)}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 6,
                  minHeight: 36,
                  paddingHorizontal: 14,
                  borderRadius: 18,
                  borderWidth: on ? 1.5 : 1,
                  borderColor: on ? t.colors.teal : t.colors.line,
                  backgroundColor: on ? t.colors.tealSoft : t.colors.surface2,
                }}>
                <Text variant="bodyStrong" color={on ? 'tealText' : 'ink'}>
                  {currencyInfo(code).symbol.trim()}
                </Text>
                <Text variant="footnote" color={on ? 'tealText' : 'ink2'}>
                  {code}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      ) : null}
      {ROWS.map((row, r) => (
        <View key={r} style={styles.row}>
          {row.map((c, i) => cell(c, r * 4 + i))}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingHorizontal: 16,
    height: 46,
  },
  row: {flexDirection: 'row'},
  key: {
    flex: 1,
    height: 54,
    alignItems: 'center',
    justifyContent: 'center',
    borderTopWidth: StyleSheet.hairlineWidth,
    borderLeftWidth: StyleSheet.hairlineWidth,
  },
});
