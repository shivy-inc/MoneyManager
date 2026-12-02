import React, {useState} from 'react';
import {ScrollView, Switch, View} from 'react-native';
import {Button} from '~/components/Button';
import {Card} from '~/components/Card';
import {Divider, ListRow} from '~/components/ListRow';
import {Text} from '~/components/Text';
import {TextField} from '~/components/TextField';
import {Pressable} from 'react-native';
import {useTheme} from '~/layout/ThemeProvider';
import {minorToInput, parseAmount} from '~/domain';
import {useDataPick} from '~/stores/data';

const DAYS = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
];

export function TransactionSettingsScreen(): React.JSX.Element {
  const t = useTheme();
  const {appSettings, setSetting} = useDataPick('appSettings', 'setSetting');
  const [budget, setBudget] = useState(
    appSettings.monthlyBudgetMinor
      ? minorToInput(appSettings.monthlyBudgetMinor)
      : '',
  );
  const [budgetError, setBudgetError] = useState<string | null>(null);

  const stepper = (label: string, onPress: () => void, char: string) => (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={{
        width: 44,
        height: 44,
        borderRadius: 10,
        backgroundColor: t.colors.surface2,
        alignItems: 'center',
        justifyContent: 'center',
      }}>
      <Text variant="headline">{char}</Text>
    </Pressable>
  );
  const saveBudget = async () => {
    if (!budget.trim()) {
      setBudgetError(null);
      return setSetting('monthlyBudgetMinor', null);
    }
    const m = parseAmount(budget);
    if (!m) {
      return setBudgetError('Enter a valid amount.');
    }
    setBudgetError(null);
    await setSetting('monthlyBudgetMinor', String(m));
  };

  return (
    <ScrollView
      automaticallyAdjustKeyboardInsets
      alwaysBounceVertical={false}
      style={{backgroundColor: t.colors.bg}}
      contentContainerStyle={{padding: 16, gap: 16}}
      keyboardShouldPersistTaps="handled">
      <Card style={{overflow: 'hidden'}}>
        <ListRow
          icon="cal"
          title="Month starts on day"
          subtitle="Day of the month your budget period begins"
          chevron={false}
          right={
            <View style={{flexDirection: 'row', alignItems: 'center', gap: 8}}>
              {stepper(
                'Earlier start day',
                () =>
                  setSetting(
                    'monthStartDay',
                    String(Math.max(1, appSettings.monthStartDay - 1)),
                  ),
                '−',
              )}
              <Text
                variant="bodyStrong"
                style={{minWidth: 24, textAlign: 'center'}}>
                {appSettings.monthStartDay}
              </Text>
              {stepper(
                'Later start day',
                () =>
                  setSetting(
                    'monthStartDay',
                    String(Math.min(28, appSettings.monthStartDay + 1)),
                  ),
                '+',
              )}
            </View>
          }
        />
        <Divider />
        <ListRow
          icon="week"
          title="Week starts on"
          value={DAYS[appSettings.weekStartDay]}
          chevron={false}
          right={stepper(
            'Next week start day',
            () =>
              setSetting(
                'weekStartDay',
                String((appSettings.weekStartDay + 1) % 7),
              ),
            '›',
          )}
        />
        <Divider />
        <ListRow
          icon="auto"
          title="Autocomplete descriptions"
          chevron={false}
          right={
            <Switch
              accessibilityLabel="Autocomplete descriptions"
              value={appSettings.autocomplete}
              onValueChange={v => setSetting('autocomplete', v ? '1' : '0')}
              trackColor={{true: t.colors.primary, false: t.colors.line}}
            />
          }
        />
      </Card>
      <Card style={{padding: 14, gap: 10}}>
        <Text variant="bodyStrong">Monthly budget</Text>
        <Text variant="footnote" color="ink2">
          Optional overall limit shown on Daily. Leave empty for none.
        </Text>
        <TextField
          label="Amount"
          value={budget}
          onChangeText={setBudget}
          keyboardType="decimal-pad"
          placeholder="No budget"
        />
        {budgetError ? (
          <Text variant="callout" color="redText">
            {budgetError}
          </Text>
        ) : null}
        <Button label="Save budget" kind="secondary" onPress={saveBudget} />
      </Card>
    </ScrollView>
  );
}
