import React, {useState} from 'react';
import {Alert, Pressable, ScrollView, View} from 'react-native';
import {BottomSheet} from '~/components/BottomSheet';
import {Button} from '~/components/Button';
import {Card} from '~/components/Card';
import {HeaderAddButton} from '~/components/HeaderAddButton';
import {Icon} from '~/components/Icon';
import {Divider} from '~/components/ListRow';
import {SectionHeader} from '~/components/SectionHeader';
import {Text} from '~/components/Text';
import {TextField} from '~/components/TextField';
import {useTheme} from '~/layout/ThemeProvider';
import {useNav} from '~/layout/useNav';
import {
  CURRENCIES,
  SubCurrency,
  currencyInfo,
  formatMoney,
  formatRate,
  parseRate,
} from '~/domain';
import {useData} from '~/stores/data';

/** Round badge showing a currency symbol. */
export function CurrencyBadge({
  code,
  active,
}: {
  code: string;
  active?: boolean;
}): React.JSX.Element {
  const t = useTheme();
  const sym = currencyInfo(code).symbol.trim();
  return (
    <View
      style={{
        width: 40,
        height: 40,
        borderRadius: 20,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: active ? t.colors.tealSoft : t.colors.surface2,
      }}>
      <Text
        variant={sym.length > 2 ? 'footnote' : 'headline'}
        color={active ? 'tealText' : 'ink2'}
        numberOfLines={1}
        adjustsFontSizeToFit>
        {sym}
      </Text>
    </View>
  );
}

function CurrencyRow({
  code,
  subtitle,
  active,
  right,
  onPress,
}: {
  code: string;
  subtitle?: string;
  active?: boolean;
  right?: React.ReactNode;
  onPress: () => void;
}): React.JSX.Element {
  const t = useTheme();
  const info = currencyInfo(code);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${info.name}${subtitle ? `, ${subtitle}` : ''}`}
      onPress={onPress}
      style={({pressed}) => ({
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        minHeight: 60,
        paddingHorizontal: 14,
        paddingVertical: 8,
        backgroundColor: pressed ? t.colors.surface2 : 'transparent',
      })}>
      <CurrencyBadge code={code} active={active} />
      <View style={{flex: 1}}>
        <Text variant="bodyStrong">{info.name}</Text>
        <Text variant="footnote" color="ink2">
          {subtitle ?? info.code}
        </Text>
      </View>
      {right ?? <Icon name="chevR" size={18} color={t.colors.ink3} />}
    </Pressable>
  );
}

type Picker = 'main' | 'add' | null;

/** The header "+" lives outside the screen; it calls whichever screen is mounted. */
let openAddPicker: (() => void) | null = null;
const AddSubButton = () => (
  <HeaderAddButton label="Add sub currency" onPress={() => openAddPicker?.()} />
);

export function CurrenciesScreen(): React.JSX.Element {
  const t = useTheme();
  const nav = useNav();
  const {appSettings, setSetting} = useData();
  const main = appSettings.currency;
  const subs = appSettings.subCurrencies;

  const [picker, setPicker] = useState<Picker>(null);
  const [editing, setEditing] = useState<string | null>(null); // sub code
  const [rateText, setRateText] = useState('');
  const [error, setError] = useState<string | null>(null);

  React.useLayoutEffect(() => {
    nav.setOptions({headerRight: AddSubButton});
    openAddPicker = () => setPicker('add');
    return () => {
      openAddPicker = null;
    };
  }, [nav]);

  const writeSubs = (list: SubCurrency[]) =>
    setSetting('subCurrencies', JSON.stringify(list));

  const openRate = (code: string) => {
    const existing = subs.find(s => s.code === code);
    setRateText(existing ? formatRate(existing.rate) : '');
    setError(null);
    setEditing(code);
  };

  const saveRate = async () => {
    const rate = parseRate(rateText);
    if (rate === null || editing === null) {
      return setError('Enter a rate greater than zero (up to 6 decimals).');
    }
    const exists = subs.some(s => s.code === editing);
    await writeSubs(
      exists
        ? subs.map(s => (s.code === editing ? {code: editing, rate} : s))
        : [...subs, {code: editing, rate}],
    );
    setEditing(null);
  };

  const removeSub = (code: string) =>
    Alert.alert(
      `Remove ${currencyInfo(code).name}?`,
      'Entries already made in it keep their amounts.',
      [
        {text: 'Cancel', style: 'cancel'},
        {
          text: 'Remove',
          style: 'destructive',
          onPress: async () => {
            await writeSubs(subs.filter(s => s.code !== code));
            setEditing(null);
          },
        },
      ],
    );

  const changeMain = (code: string) => {
    setPicker(null);
    if (code === main) {
      return;
    }
    const info = currencyInfo(code);
    Alert.alert(
      `Switch main currency to ${info.code}?`,
      `Existing amounts aren't converted; they will show in ${info.name}. ` +
        'Sub currency rates are against the main currency, so check them after switching.',
      [
        {text: 'Cancel', style: 'cancel'},
        {
          text: 'Switch',
          onPress: async () => {
            if (subs.some(s => s.code === code)) {
              await writeSubs(subs.filter(s => s.code !== code));
            }
            await setSetting('currency', code);
          },
        },
      ],
    );
  };

  const pickerList =
    picker === 'add'
      ? CURRENCIES.filter(
          c => c.code !== main && !subs.some(s => s.code === c.code),
        )
      : CURRENCIES;
  const editingInfo = editing ? currencyInfo(editing) : null;
  const preview = parseRate(rateText);

  return (
    <View style={{flex: 1, backgroundColor: t.colors.bg}}>
      <ScrollView
        alwaysBounceVertical={false}
        contentContainerStyle={{padding: 16, gap: 16, paddingBottom: 40}}>
        <View style={{gap: 6}}>
          <SectionHeader title="Main currency" />
          <Card style={{overflow: 'hidden'}}>
            <CurrencyRow
              code={main}
              active
              subtitle={`${main} · totals, balances and stats`}
              onPress={() => setPicker('main')}
            />
          </Card>
        </View>

        <View style={{gap: 6}}>
          <SectionHeader title="Sub currencies" />
          {subs.length ? (
            <Card style={{overflow: 'hidden'}}>
              {subs.map((s, i) => (
                <React.Fragment key={s.code}>
                  {i > 0 ? <Divider /> : null}
                  <CurrencyRow
                    code={s.code}
                    subtitle={`1 ${s.code} = ${currencyInfo(
                      main,
                    ).symbol.trim()}${formatRate(s.rate)}`}
                    onPress={() => openRate(s.code)}
                  />
                </React.Fragment>
              ))}
            </Card>
          ) : (
            <Card style={{padding: 16, gap: 4}}>
              <Text variant="bodyStrong">No sub currencies</Text>
              <Text variant="footnote" color="ink2">
                Tap + to add one, e.g. for a trip abroad. You can then type
                amounts in it and they're converted at your rate.
              </Text>
            </Card>
          )}
          <Text variant="footnote" color="ink2" style={{paddingHorizontal: 4}}>
            Entries made in a sub currency are converted to {main} when saved
            and keep their original amount. Changing a rate doesn't change
            entries already saved.
          </Text>
        </View>
      </ScrollView>

      <BottomSheet
        visible={picker !== null}
        title={picker === 'main' ? 'Main currency' : 'Add sub currency'}
        onClose={() => setPicker(null)}>
        <View style={{paddingBottom: 8}}>
          {pickerList.map((c, i) => (
            <React.Fragment key={c.code}>
              {i > 0 ? <Divider /> : null}
              <CurrencyRow
                code={c.code}
                active={picker === 'main' && c.code === main}
                right={
                  picker === 'main' && c.code === main ? (
                    <Icon name="check" size={22} color={t.colors.tealText} />
                  ) : (
                    <View />
                  )
                }
                onPress={() => {
                  if (picker === 'main') {
                    changeMain(c.code);
                  } else {
                    setPicker(null);
                    // Let the list close before the rate sheet opens.
                    setTimeout(() => openRate(c.code), 350);
                  }
                }}
              />
            </React.Fragment>
          ))}
        </View>
      </BottomSheet>

      <BottomSheet
        visible={editing !== null}
        title={editingInfo?.name ?? ''}
        onClose={() => setEditing(null)}>
        <View style={{gap: 12, paddingBottom: 8}}>
          <TextField
            label={`1 ${editing ?? ''} = ? ${main}`}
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
              (preview && editing
                ? `${formatMoney(10000, {
                    currency: editing,
                    trimZeros: true,
                  })} = ${formatMoney(Math.round(preview * 10000))}`
                : 'How much one unit is worth in your main currency.')}
          </Text>
          <View style={{flexDirection: 'row', gap: 10}}>
            {editing && subs.some(s => s.code === editing) ? (
              <Button
                label="Remove"
                kind="secondary"
                onPress={() => removeSub(editing)}
                style={{flex: 1}}
              />
            ) : (
              <Button
                label="Cancel"
                kind="secondary"
                onPress={() => setEditing(null)}
                style={{flex: 1}}
              />
            )}
            <Button label="Save" onPress={saveRate} style={{flex: 1}} />
          </View>
        </View>
      </BottomSheet>
    </View>
  );
}
