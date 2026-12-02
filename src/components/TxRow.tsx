import React from 'react';
import {Pressable, View} from 'react-native';
import {Text} from './Text';
import {IconTile} from './IconTile';
import {useTheme} from '~/layout/ThemeProvider';
import {formatMoney} from '~/domain';
import {useAccountMap, useCategoryMap} from '~/stores/hooks';
import type {TxLite} from '~/domain';

/** One transaction line. Memoised: lists pass a stable `onPress(tx)`. */
export const TxRow = React.memo(function TxRowView({
  tx,
  onPress,
  showDay,
}: {
  tx: TxLite;
  onPress?: (tx: TxLite) => void;
  showDay?: boolean;
}): React.JSX.Element {
  const t = useTheme();
  const cats = useCategoryMap();
  const accounts = useAccountMap();
  const cat = tx.categoryId === null ? undefined : cats.get(tx.categoryId);
  const acc = accounts.get(tx.accountId)?.name ?? '';
  const isTransfer = tx.type === 'transfer';
  const parent = cat?.parentId ? cats.get(cat.parentId) : undefined;
  const color = isTransfer
    ? t.colors.slate
    : cat?.color ?? parent?.color ?? t.colors.slate;
  const icon = isTransfer ? 'swap' : cat?.icon ?? parent?.icon ?? 'spark';
  const title =
    tx.description || (isTransfer ? 'Transfer' : cat?.name ?? 'Uncategorised');
  const to = tx.toAccountId ? accounts.get(tx.toAccountId)?.name : '';
  const meta = isTransfer
    ? `${acc} → ${to}`
    : `${parent ? `${parent.name} › ` : ''}${cat?.name ?? '—'} · ${acc}`;
  // No +/- prefix: colour carries the direction (blue = received, red = spent).
  const amt = formatMoney(tx.amountMinor);
  const original =
    tx.currency && tx.foreignAmountMinor != null
      ? formatMoney(tx.foreignAmountMinor, {currency: tx.currency})
      : null;
  const amtColor =
    tx.type === 'income'
      ? t.colors.blue
      : isTransfer
      ? t.colors.ink3
      : t.colors.redText;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${title}, ${amt}${original ? ` (${original})` : ''}`}
      onPress={onPress ? () => onPress(tx) : undefined}
      style={{
        minHeight: 56,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        paddingVertical: 8,
        paddingHorizontal: 14,
      }}>
      <IconTile icon={icon} color={color} />
      <View style={{flex: 1}}>
        <Text variant="bodyStrong" numberOfLines={1}>
          {title}
        </Text>
        <Text variant="footnote" color="ink2" numberOfLines={1}>
          {showDay ? `${tx.day} · ${meta}` : meta}
        </Text>
      </View>
      <View style={{alignItems: 'flex-end'}}>
        <Text variant="amount" color={amtColor}>
          {amt}
        </Text>
        {original ? (
          <Text variant="footnote" color="ink2">
            {original}
          </Text>
        ) : null}
      </View>
    </Pressable>
  );
});
