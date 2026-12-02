import React, {useState} from 'react';
import {Alert, View} from 'react-native';
import {BottomSheet} from '~/components/BottomSheet';
import {Button} from '~/components/Button';
import {Text} from '~/components/Text';
import {TextField} from '~/components/TextField';
import {
  SubCurrency,
  currencyInfo,
  formatMoney,
  formatRate,
  parseRate,
} from '~/domain';

/** Rate editor for one sub currency ("1 USD = ? INR"); `code` null = closed. */
export function RateSheet({
  code,
  main,
  subs,
  writeSubs,
  onClose,
}: {
  code: string | null;
  main: string;
  subs: SubCurrency[];
  writeSubs: (list: SubCurrency[]) => Promise<unknown>;
  onClose: () => void;
}): React.JSX.Element {
  const [rateText, setRateText] = useState('');
  const [error, setError] = useState<string | null>(null);
  // Prefill with the current rate each time the sheet opens.
  React.useEffect(() => {
    if (code) {
      const existing = subs.find(s => s.code === code);
      setRateText(existing ? formatRate(existing.rate) : '');
      setError(null);
    }
  }, [code, subs]);
  const editingInfo = code ? currencyInfo(code) : null;
  const preview = parseRate(rateText);

  const saveRate = async () => {
    const rate = parseRate(rateText);
    if (rate === null || code === null) {
      return setError('Enter a rate greater than zero (up to 6 decimals).');
    }
    const exists = subs.some(s => s.code === code);
    await writeSubs(
      exists
        ? subs.map(s => (s.code === code ? {code: code, rate} : s))
        : [...subs, {code: code, rate}],
    );
    onClose();
  };

  const removeSub = (c: string) =>
    Alert.alert(
      `Remove ${currencyInfo(c).name}?`,
      'Entries already made in it keep their amounts.',
      [
        {text: 'Cancel', style: 'cancel'},
        {
          text: 'Remove',
          style: 'destructive',
          onPress: async () => {
            await writeSubs(subs.filter(s => s.code !== c));
            onClose();
          },
        },
      ],
    );

  return (
    <BottomSheet
      visible={code !== null}
      title={editingInfo?.name ?? ''}
      onClose={() => onClose()}>
      <View style={{gap: 12, paddingBottom: 8}}>
        <TextField
          label={`1 ${code ?? ''} = ? ${main}`}
          value={rateText}
          onChangeText={v => {
            setRateText(v);
            setError(null);
          }}
          keyboardType="decimal-pad"
          placeholder="0.00"
          autoFocus
          onSubmitEditing={saveRate}
        />
        <Text variant="footnote" color={error ? 'redText' : 'ink2'}>
          {error ??
            (preview && code
              ? `${formatMoney(10000, {
                  currency: code,
                  trimZeros: true,
                })} = ${formatMoney(Math.round(preview * 10000))}`
              : 'How much one unit is worth in your main currency.')}
        </Text>
        <View style={{flexDirection: 'row', gap: 10}}>
          {code && subs.some(s => s.code === code) ? (
            <Button
              label="Remove"
              kind="secondary"
              onPress={() => removeSub(code)}
              style={{flex: 1}}
            />
          ) : (
            <Button
              label="Cancel"
              kind="secondary"
              onPress={() => onClose()}
              style={{flex: 1}}
            />
          )}
          <Button label="Save" onPress={saveRate} style={{flex: 1}} />
        </View>
      </View>
    </BottomSheet>
  );
}
