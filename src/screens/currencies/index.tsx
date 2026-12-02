import React, {useState} from 'react';
import {Alert, ScrollView, View} from 'react-native';
import {BottomSheet} from '~/components/BottomSheet';
import {Card} from '~/components/Card';
import {HeaderAddButton} from '~/components/HeaderAddButton';
import {Icon} from '~/components/Icon';
import {Divider} from '~/components/ListRow';
import {SectionHeader} from '~/components/SectionHeader';
import {Text} from '~/components/Text';
import {useTheme} from '~/layout/ThemeProvider';
import {useNav} from '~/layout/useNav';
import {CURRENCIES, SubCurrency, currencyInfo, formatRate} from '~/domain';
import {useDataPick} from '~/stores/data';
import {CurrencyRow} from './CurrencyRow';
import {RateSheet} from './RateSheet';

type Picker = 'main' | 'add' | null;

/** The header "+" lives outside the screen; it calls whichever screen is mounted. */
let openAddPicker: (() => void) | null = null;
const AddSubButton = () => (
  <HeaderAddButton label="Add sub currency" onPress={() => openAddPicker?.()} />
);

export function CurrenciesScreen(): React.JSX.Element {
  const t = useTheme();
  const nav = useNav();
  const {appSettings, setSetting} = useDataPick('appSettings', 'setSetting');
  const main = appSettings.currency;
  const subs = appSettings.subCurrencies;

  const [picker, setPicker] = useState<Picker>(null);
  const [editing, setEditing] = useState<string | null>(null); // sub code

  React.useLayoutEffect(() => {
    nav.setOptions({headerRight: AddSubButton});
    openAddPicker = () => setPicker('add');
    return () => {
      openAddPicker = null;
    };
  }, [nav]);

  const writeSubs = (list: SubCurrency[]) =>
    setSetting('subCurrencies', JSON.stringify(list));

  const openRate = (code: string) => setEditing(code);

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

      <RateSheet
        code={editing}
        main={main}
        subs={subs}
        writeSubs={writeSubs}
        onClose={() => setEditing(null)}
      />
    </View>
  );
}
