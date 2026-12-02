import React, {useState} from 'react';
import {Alert, Keyboard, ScrollView, View} from 'react-native';
import {useRoute} from '@react-navigation/native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {AmountField} from '~/components/AmountField';
import {AmountPad} from '~/components/AmountPad';
import {Button} from '~/components/Button';
import {MonthStepper} from '~/components/MonthStepper';
import {PickerField} from '~/components/PickerField';
import {IconTile} from '~/components/IconTile';
import {Segmented} from '~/components/Segmented';
import {Text} from '~/components/Text';
import {TextField} from '~/components/TextField';
import {useTheme} from '~/layout/ThemeProvider';
import {useNav} from '~/layout/useNav';
import {evaluateAmount, longDayLabel, minorToInput, todayLocal} from '~/domain';
import {getDb} from '~/db/client';
import {AnyDb, deleteRecurrence, saveRecurrence} from '~/api/repo';
import {useData} from '~/stores/data';
import {AccountSheet, CategorySheet, DateSheet} from '~/components/Pickers';

type Kind = 'expense' | 'income' | 'transfer';

/** Create or edit a repeat (recurrence). Changes apply to future occurrences only. */
export function RepeatEditScreen(): React.JSX.Element {
  const t = useTheme();
  const nav = useNav();
  const insets = useSafeAreaInsets();
  const {recurrenceId} = (useRoute().params ?? {}) as {recurrenceId?: number};
  const {recurrences, categories, accounts, appSettings, reload} = useData();
  const existing = recurrences.find(r => r.id === recurrenceId);
  const active = accounts.filter(a => !a.archived);

  const [kind, setKind] = useState<Kind>(existing?.type ?? 'expense');
  const [amount, setAmount] = useState(
    existing ? minorToInput(existing.amountMinor) : '',
  );
  const [description, setDescription] = useState(existing?.description ?? '');
  const [categoryId, setCategoryId] = useState<number | null>(
    existing?.categoryId ?? null,
  );
  const [accountId, setAccountId] = useState<number | null>(
    existing?.accountId ?? active[0]?.id ?? null,
  );
  const [toAccountId, setToAccountId] = useState<number | null>(
    existing?.toAccountId ?? null,
  );
  const [every, setEvery] = useState(existing?.every ?? 1);
  const [nextDate, setNextDate] = useState(existing?.nextDate ?? todayLocal());
  const [sheet, setSheet] = useState<'cat' | 'acc' | 'to' | 'date' | null>(
    null,
  );
  const [error, setError] = useState<string | null>(null);
  const [padOpen, setPadOpen] = useState(!existing);
  const openPad = () => {
    Keyboard.dismiss();
    setSheet(null);
    setPadOpen(true);
  };
  const openSheet = (s: 'cat' | 'acc' | 'to' | 'date') => {
    setPadOpen(false);
    setSheet(s);
  };

  React.useLayoutEffect(() => {
    nav.setOptions({title: existing ? 'Edit repeat' : 'New repeat'});
  }, [nav, existing]);

  const cat = categories.find(c => c.id === categoryId);
  const parent = cat?.parentId
    ? categories.find(c => c.id === cat.parentId)
    : undefined;
  const acc = accounts.find(a => a.id === accountId);
  const toAcc = accounts.find(a => a.id === toAccountId);

  const changeKind = (k: Kind) => {
    setKind(k);
    if (k !== kind) {
      setCategoryId(null);
    }
    setError(null);
  };

  const save = async () => {
    const minor = evaluateAmount(amount);
    if (!minor || minor <= 0) {
      return setError('Enter an amount greater than zero.');
    }
    if (kind !== 'transfer' && !categoryId) {
      return setError('Choose a category.');
    }
    if (!accountId) {
      return setError('Choose an account.');
    }
    if (kind === 'transfer' && (!toAccountId || toAccountId === accountId)) {
      return setError('Choose a different account to transfer to.');
    }
    await saveRecurrence(getDb() as unknown as AnyDb, existing?.id ?? null, {
      type: kind,
      amountMinor: minor,
      description,
      categoryId,
      accountId,
      toAccountId,
      every,
      nextDate,
    });
    await reload();
    nav.goBack();
  };

  const remove = () =>
    Alert.alert(
      'Stop this repeat?',
      'Past transactions stay; no new ones will be created.',
      [
        {text: 'Keep', style: 'cancel'},
        {
          text: 'Stop repeat',
          style: 'destructive',
          onPress: async () => {
            await deleteRecurrence(getDb() as unknown as AnyDb, existing!.id);
            await reload();
            nav.goBack();
          },
        },
      ],
    );

  return (
    <View style={{flex: 1, backgroundColor: t.colors.bg}}>
      <ScrollView
        automaticallyAdjustKeyboardInsets
        keyboardDismissMode="interactive"
        alwaysBounceVertical={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{padding: 16, gap: 14, paddingBottom: 24}}>
        <Segmented
          value={kind}
          onChange={changeKind}
          options={[
            {value: 'income', label: 'Income'},
            {value: 'expense', label: 'Expense'},
            {value: 'transfer', label: 'Transfer'},
          ]}
        />
        <PickerField
          label="Next date"
          value={longDayLabel(nextDate)}
          onPress={() => openSheet('date')}
        />
        <MonthStepper every={every} onChange={setEvery} />
        <AmountField
          value={amount}
          currency={appSettings.currency}
          active={padOpen}
          color={kind === 'income' ? t.colors.blue : undefined}
          onPress={openPad}
        />
        {kind !== 'transfer' ? (
          <PickerField
            label="Category"
            value={cat?.name ?? ''}
            onPress={() => openSheet('cat')}
            left={
              cat ? (
                <IconTile
                  icon={cat.icon ?? parent?.icon ?? 'spark'}
                  color={cat.color ?? parent?.color ?? t.colors.teal}
                  size={30}
                />
              ) : null
            }
            sub={parent?.name}
          />
        ) : null}
        <PickerField
          label={kind === 'transfer' ? 'From account' : 'Account'}
          value={acc?.name ?? ''}
          onPress={() => openSheet('acc')}
        />
        {kind === 'transfer' ? (
          <PickerField
            label="To account"
            value={toAcc?.name ?? ''}
            onPress={() => openSheet('to')}
          />
        ) : null}
        <TextField
          label="Description"
          value={description}
          onChangeText={setDescription}
          onFocus={() => setPadOpen(false)}
          placeholder="e.g. Rent"
        />
        <Text variant="footnote" color="ink2">
          Changes apply to future occurrences. Transactions already created stay
          as they are.
        </Text>
        {error ? (
          <Text variant="callout" color="redText" accessibilityRole="alert">
            {error}
          </Text>
        ) : null}
      </ScrollView>
      {padOpen ? (
        <AmountPad
          value={amount}
          onChange={v => {
            setAmount(v);
            setError(null);
          }}
          onClose={() => setPadOpen(false)}
          onDone={v => {
            setAmount(v);
            setPadOpen(false);
          }}
        />
      ) : (
        <View
          style={{
            flexDirection: 'row',
            gap: 10,
            padding: 16,
            paddingBottom: insets.bottom + 12,
          }}>
          {existing ? (
            <Button
              label="Stop"
              kind="secondary"
              onPress={remove}
              style={{flex: 1}}
            />
          ) : null}
          <Button
            label="Cancel"
            kind="secondary"
            onPress={() => nav.goBack()}
            style={{flex: 1}}
          />
          <Button label="Save" onPress={save} style={{flex: 1}} />
        </View>
      )}

      <CategorySheet
        visible={sheet === 'cat'}
        type={kind === 'income' ? 'income' : 'expense'}
        categories={categories}
        selectedId={categoryId}
        onClose={() => setSheet(null)}
        onSelect={id => {
          setCategoryId(id);
          setSheet(null);
          setError(null);
        }}
      />
      <AccountSheet
        visible={sheet === 'acc'}
        title={kind === 'transfer' ? 'From account' : 'Account'}
        accounts={active}
        selectedId={accountId}
        onClose={() => setSheet(null)}
        onSelect={id => {
          setAccountId(id);
          setSheet(null);
        }}
      />
      <AccountSheet
        visible={sheet === 'to'}
        title="To account"
        accounts={active.filter(a => a.id !== accountId)}
        selectedId={toAccountId}
        onClose={() => setSheet(null)}
        onSelect={id => {
          setToAccountId(id);
          setSheet(null);
        }}
      />
      <DateSheet
        visible={sheet === 'date'}
        day={nextDate}
        weekStartDay={appSettings.weekStartDay}
        onClose={() => setSheet(null)}
        onSelect={d => {
          setNextDate(d);
          setSheet(null);
        }}
      />
    </View>
  );
}
