import React, {useMemo, useState} from 'react';
import {
  Alert,
  Keyboard,
  KeyboardAvoidingView,
  Linking,
  Platform,
  Pressable,
  ScrollView,
  Switch,
  View,
} from 'react-native';
import {useRoute} from '@react-navigation/native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {AmountField} from '~/components/AmountField';
import {AmountPad} from '~/components/AmountPad';
import {Button} from '~/components/Button';
import {Icon} from '~/components/Icon';
import {IconTile} from '~/components/IconTile';
import {Segmented} from '~/components/Segmented';
import {Text} from '~/components/Text';
import {TextField} from '~/components/TextField';
import {useToast} from '~/components/Toast';
import {useTheme} from '~/layout/ThemeProvider';
import {useNav} from '~/layout/useNav';
import {
  longDayLabel,
  minorToInput,
  evaluateAmount,
  currencyInfo,
  formatMoney,
  formatRate,
  toMain,
  suggestDescriptions,
  todayLocal,
} from '~/domain';
import {useData} from '~/stores/data';
import {UPI_APP_NAMES, UpiApp, UpiPayee, buildUpiLink} from '~/utils/upi';
import {AccountSheet, CategorySheet, DateSheet} from './pickers';

type Kind = 'expense' | 'income' | 'transfer';

/** Positive paise from the keypad text (a plain number or an expression). */
const validAmount = (text: string): number | null => {
  const v = evaluateAmount(text);
  return v !== null && v > 0 ? v : null;
};

export function TxEditScreen(): React.JSX.Element {
  const t = useTheme();
  const nav = useNav();
  const insets = useSafeAreaInsets();
  const toast = useToast();
  const params = (useRoute().params ?? {}) as {
    transactionId?: number;
    day?: string;
    upi?: UpiPayee;
  };
  const upi = params.upi;
  const {
    transactions,
    categories,
    accounts,
    appSettings,
    saveTransaction,
    deleteTransaction,
    undoDelete,
    upiPayees,
    rememberUpiPayee,
  } = useData();
  const existing = params.transactionId
    ? transactions.find(x => x.id === params.transactionId)
    : undefined;
  const isEdit = !!existing;

  const [kind, setKind] = useState<Kind>(existing?.type ?? 'expense');
  const main = appSettings.currency;
  // Entries typed in a sub currency are edited in that currency.
  const [currency, setCurrency] = useState(
    existing?.currency && existing.foreignAmountMinor !== null
      ? existing.currency
      : main,
  );
  const [amount, setAmount] = useState(
    existing
      ? minorToInput(
          existing.currency && existing.foreignAmountMinor !== null
            ? existing.foreignAmountMinor
            : existing.amountMinor,
        )
      : upi?.am
      ? minorToInput(upi.am)
      : '',
  );
  // What was last used for a scanned UPI ID (category, description, note).
  const known = upi
    ? upiPayees.find(p => p.upiId === upi.pa.trim().toLowerCase())
    : undefined;
  const [description, setDescription] = useState(
    existing?.description ??
      (upi ? known?.description ?? upi.pn ?? upi.pa : ''),
  );
  // The QR's own note wins over the remembered one.
  const [note, setNote] = useState(
    existing?.note ?? upi?.tn ?? known?.note ?? '',
  );
  // A scanned UPI ID we've paid before brings back its category.
  const [categoryId, setCategoryId] = useState<number | null>(() => {
    if (existing) {
      return existing.categoryId;
    }
    if (!upi) {
      return null;
    }
    const c = categories.find(x => x.id === known?.categoryId);
    return c && c.type === 'expense' ? c.id : null;
  });
  const [payApp, setPayApp] = useState<UpiApp>(appSettings.defaultPaymentApp);
  // New entries start without an account; the form walks you to it.
  const [accountId, setAccountId] = useState<number | null>(
    existing?.accountId ?? null,
  );
  const [toAccountId, setToAccountId] = useState<number | null>(
    existing?.toAccountId ?? null,
  );
  const [day, setDay] = useState(existing?.day ?? params.day ?? todayLocal());
  const [repeat, setRepeat] = useState(false);
  const [every, setEvery] = useState(1);
  const [sheet, setSheet] = useState<'cat' | 'acc' | 'to' | 'date' | null>(
    null,
  );
  const [error, setError] = useState<string | null>(null);
  // New entries start on the keypad; scanned codes with an amount and edits don't.
  const [padOpen, setPadOpen] = useState(!existing && !upi?.am);
  const openPad = () => {
    Keyboard.dismiss();
    setSheet(null);
    setPadOpen(true);
  };
  const openSheet = (s: 'cat' | 'acc' | 'to' | 'date') => {
    setPadOpen(false);
    setSheet(s);
  };
  /**
   * New entries are guided: amount → category → account (→ to account).
   * Called after a step finishes; opens the first thing still missing.
   * The short delay lets the closing sheet finish before the next one opens.
   */
  const guideNext = (state: {
    categoryId: number | null;
    accountId: number | null;
    toAccountId: number | null;
  }) => {
    if (isEdit) {
      return;
    }
    const next =
      kind !== 'transfer' && state.categoryId === null
        ? 'cat'
        : state.accountId === null
        ? 'acc'
        : kind === 'transfer' && state.toAccountId === null
        ? 'to'
        : null;
    if (next) {
      setTimeout(() => setSheet(next), 350);
    }
  };
  const current = {categoryId, accountId, toAccountId};

  const catById = useMemo(
    () => new Map(categories.map(c => [c.id, c])),
    [categories],
  );
  const cat = categoryId ? catById.get(categoryId) : undefined;
  const parent = cat?.parentId ? catById.get(cat.parentId) : undefined;
  const acc = accounts.find(a => a.id === accountId);
  const toAcc = accounts.find(a => a.id === toAccountId);
  const suggestions = useMemo(
    () =>
      appSettings.autocomplete && !isEdit
        ? suggestDescriptions(transactions, description)
        : [],
    [appSettings.autocomplete, isEdit, transactions, description],
  );

  const pickSuggestion = (s: string) => {
    setDescription(s);
    const prev = transactions.find(x => x.description === s);
    if (prev && !amount) {
      setAmount(minorToInput(prev.amountMinor));
    }
    if (prev && prev.type === kind && prev.categoryId) {
      setCategoryId(prev.categoryId);
    }
  };
  const changeKind = (k: Kind) => {
    setKind(k);
    if (k !== 'transfer' && cat && cat.type !== k) {
      setCategoryId(null);
    }
  };

  /** Returns the amount in paise when the form is complete, else shows an error. */
  const validate = (): number | null => {
    const minor = validAmount(amount);
    if (!minor) {
      setError('Enter an amount greater than zero.');
      return null;
    }
    if (accountId === null) {
      setError('Choose an account.');
      return null;
    }
    if (kind === 'transfer') {
      if (toAccountId === null || toAccountId === accountId) {
        setError('Choose two different accounts.');
        return null;
      }
    } else if (categoryId === null) {
      setError('Choose a category.');
      return null;
    }
    return minor;
  };

  /** Rate to main: the entry's own rate when editing in its currency, else the current one. */
  const rate = ((): number | null => {
    if (currency === main) {
      return 1;
    }
    if (
      existing?.currency === currency &&
      existing.foreignAmountMinor &&
      existing.foreignAmountMinor > 0
    ) {
      return existing.amountMinor / existing.foreignAmountMinor;
    }
    return (
      appSettings.subCurrencies.find(s => s.code === currency)?.rate ?? null
    );
  })();
  const typed = validAmount(amount);
  const converted =
    currency !== main && typed !== null && rate !== null
      ? toMain(typed, rate)
      : null;
  // Pad shows the main currency plus sub currencies (and this entry's own, if since removed).
  const padCurrencies = upi
    ? [main]
    : [
        main,
        ...appSettings.subCurrencies.map(s => s.code),
        ...(currency !== main &&
        !appSettings.subCurrencies.some(s => s.code === currency)
          ? [currency]
          : []),
      ];

  /** `minor` is what was typed, in `currency`; stored converted to the main currency. */
  const persist = (minor: number, account: number) =>
    saveTransaction(existing?.id ?? null, {
      type: kind,
      amountMinor:
        currency === main || rate === null ? minor : toMain(minor, rate),
      foreign:
        currency === main || rate === null
          ? null
          : {currency, amountMinor: minor},
      description,
      note,
      categoryId: kind === 'transfer' ? null : categoryId,
      accountId: account,
      toAccountId: kind === 'transfer' ? toAccountId : null,
      day,
      repeat: repeat && !isEdit && !upi ? {every, endDate: null} : null,
    });

  const save = async () => {
    const minor = validate();
    if (minor === null || accountId === null) {
      return;
    }
    await persist(minor, accountId);
    nav.goBack();
  };

  /** Save the expense, remember the payee's category/description/note, then hand off to the UPI app. */
  const pay = async () => {
    const minor = validate();
    if (minor === null || accountId === null || !upi) {
      return;
    }
    const link = buildUpiLink(payApp, {
      pa: upi.pa,
      pn: upi.pn,
      amountMinor: minor,
      note: upi.tn,
    });
    const canOpen = await Linking.canOpenURL(link).catch(() => false);
    if (!canOpen) {
      Alert.alert(
        `${UPI_APP_NAMES[payApp]} isn't installed`,
        'Pick another app, or change your payment apps in More › Payment apps.',
      );
      return;
    }
    await persist(minor, accountId);
    await rememberUpiPayee(upi.pa, {
      name: upi.pn,
      categoryId,
      description,
      note,
    });
    nav.goBack();
    await Linking.openURL(link).catch(() =>
      Alert.alert(
        'Could not open the payment app',
        'The expense was saved. Pay from the app directly, or delete the entry.',
      ),
    );
  };

  const remove = () => {
    if (!existing) {
      return;
    }
    Alert.alert('Delete transaction?', 'This removes it from your records.', [
      {text: 'Cancel', style: 'cancel'},
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          const row = await deleteTransaction(existing.id);
          nav.goBack();
          if (row) {
            toast({
              message: 'Transaction deleted',
              action: 'Undo',
              onAction: () => undoDelete(row),
            });
          }
        },
      },
    ]);
  };

  const field = (
    label: string,
    value: string,
    onPress: () => void,
    left?: React.ReactNode,
    sub?: string,
  ) => (
    <View style={{gap: 6}}>
      <Text variant="caption" color="ink2">
        {label}
      </Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${value || 'not set'}`}
        onPress={onPress}
        style={{
          minHeight: 48,
          flexDirection: 'row',
          alignItems: 'center',
          gap: 10,
          paddingHorizontal: 12,
          backgroundColor: t.colors.surface,
          borderWidth: 1,
          borderColor: t.colors.line,
          borderRadius: t.radii.md,
        }}>
        {left}
        <View style={{flex: 1}}>
          <Text variant="body" color={value ? 'ink' : 'ink3'}>
            {value || `Select ${label.toLowerCase()}`}
          </Text>
          {sub ? (
            <Text variant="footnote" color="ink2">
              {sub}
            </Text>
          ) : null}
        </View>
        <Icon name="chevD" size={18} color={t.colors.ink3} />
      </Pressable>
    </View>
  );

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={{flex: 1, backgroundColor: t.colors.bg}}>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: 16,
          paddingBottom: 8,
        }}>
        <Text variant="title" accessibilityRole="header">
          {isEdit ? 'Edit transaction' : upi ? 'Pay' : 'New transaction'}
        </Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Close"
          onPress={() => nav.goBack()}
          hitSlop={10}>
          <Icon
            name="close"
            size={22}
            color={t.colors.ink2}
            strokeWidth={2.25}
          />
        </Pressable>
      </View>
      <ScrollView
        alwaysBounceVertical={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{padding: 16, gap: 14, paddingBottom: 24}}>
        {upi ? (
          <View
            style={{
              padding: 12,
              gap: 10,
              borderRadius: t.radii.md,
              backgroundColor: t.colors.surface,
              borderWidth: 1,
              borderColor: t.colors.line,
            }}>
            <View>
              <Text variant="bodyStrong" numberOfLines={1}>
                {upi.pn ?? upi.pa}
              </Text>
              <Text variant="footnote" color="ink2" numberOfLines={1}>
                {upi.pa}
              </Text>
            </View>
            <View style={{flexDirection: 'row', flexWrap: 'wrap', gap: 8}}>
              {appSettings.paymentApps.map(a => {
                const on = a === payApp;
                return (
                  <Pressable
                    key={a}
                    accessibilityRole="button"
                    accessibilityState={{selected: on}}
                    onPress={() => setPayApp(a)}
                    style={{
                      minHeight: 34,
                      justifyContent: 'center',
                      paddingHorizontal: 12,
                      borderRadius: 17,
                      borderWidth: 1,
                      borderColor: on ? t.colors.teal : t.colors.line,
                      backgroundColor: on
                        ? t.colors.tealSoft
                        : t.colors.surface2,
                    }}>
                    <Text variant="callout" color={on ? 'tealText' : 'ink2'}>
                      {UPI_APP_NAMES[a]}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
        ) : (
          <Segmented
            value={kind}
            onChange={changeKind}
            options={[
              {value: 'income', label: 'Income'},
              {value: 'expense', label: 'Expense'},
              {value: 'transfer', label: 'Transfer'},
            ]}
          />
        )}
        <View style={{flexDirection: 'row', gap: 10, alignItems: 'flex-end'}}>
          <View style={{flex: 1, gap: 6}}>
            <Text variant="caption" color="ink2">
              Date
            </Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Date: ${longDayLabel(day)}`}
              onPress={() => openSheet('date')}
              style={{
                minHeight: 48,
                flexDirection: 'row',
                alignItems: 'center',
                gap: 8,
                paddingHorizontal: 12,
                backgroundColor: t.colors.surface,
                borderWidth: 1,
                borderColor: t.colors.line,
                borderRadius: t.radii.md,
              }}>
              <Icon name="cal" size={18} color={t.colors.ink2} />
              <Text variant="body" numberOfLines={1} style={{flex: 1}}>
                {longDayLabel(day)}
              </Text>
            </Pressable>
          </View>
          {!isEdit && !upi ? (
            <View style={{gap: 6, alignItems: 'center'}}>
              <Text variant="caption" color="ink2">
                Repeat
              </Text>
              <View
                style={{
                  minHeight: 48,
                  justifyContent: 'center',
                  paddingHorizontal: 12,
                  backgroundColor: t.colors.surface,
                  borderWidth: 1,
                  borderColor: t.colors.line,
                  borderRadius: t.radii.md,
                }}>
                <Switch
                  accessibilityLabel="Repeat"
                  value={repeat}
                  onValueChange={setRepeat}
                  trackColor={{true: t.colors.primary, false: t.colors.line}}
                />
              </View>
            </View>
          ) : null}
        </View>
        {repeat && !isEdit && !upi ? (
          <View style={{flexDirection: 'row', alignItems: 'center', gap: 12}}>
            <Text variant="callout" color="ink2" style={{flex: 1}}>
              Repeats every
            </Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Fewer months"
              onPress={() => setEvery(Math.max(1, every - 1))}
              style={{
                width: 44,
                height: 44,
                borderRadius: 10,
                backgroundColor: t.colors.surface2,
                alignItems: 'center',
                justifyContent: 'center',
              }}>
              <Text variant="headline">−</Text>
            </Pressable>
            <Text variant="bodyStrong">
              {every} month{every > 1 ? 's' : ''}
            </Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="More months"
              onPress={() => setEvery(Math.min(12, every + 1))}
              style={{
                width: 44,
                height: 44,
                borderRadius: 10,
                backgroundColor: t.colors.surface2,
                alignItems: 'center',
                justifyContent: 'center',
              }}>
              <Text variant="headline">+</Text>
            </Pressable>
          </View>
        ) : null}
        <AmountField
          value={amount}
          currency={currency}
          converted={
            converted !== null && rate !== null
              ? `≈ ${formatMoney(converted)} · 1 ${currency} = ${currencyInfo(
                  main,
                ).symbol.trim()}${formatRate(rate)}`
              : undefined
          }
          active={padOpen}
          invalid={!!error && !validAmount(amount)}
          color={kind === 'income' ? t.colors.blue : undefined}
          onPress={openPad}
        />
        {kind !== 'transfer'
          ? field(
              'Category',
              cat?.name ?? '',
              () => openSheet('cat'),
              cat ? (
                <IconTile
                  icon={cat.icon ?? parent?.icon ?? 'spark'}
                  color={cat.color ?? t.colors.teal}
                  size={30}
                />
              ) : null,
              parent ? parent.name : undefined,
            )
          : null}
        {field(
          kind === 'transfer' ? 'From account' : 'Account',
          acc?.name ?? '',
          () => openSheet('acc'),
        )}
        {kind === 'transfer'
          ? field('To account', toAcc?.name ?? '', () => openSheet('to'))
          : null}
        <View>
          <TextField
            label="Description"
            value={description}
            onChangeText={setDescription}
            onFocus={() => setPadOpen(false)}
            placeholder="What was it for?"
          />
          {suggestions.length > 0 ? (
            <View
              style={{
                flexDirection: 'row',
                flexWrap: 'wrap',
                gap: 8,
                marginTop: 8,
              }}>
              {suggestions.map(s => (
                <Pressable
                  key={s}
                  accessibilityRole="button"
                  onPress={() => pickSuggestion(s)}
                  style={{
                    minHeight: 36,
                    justifyContent: 'center',
                    paddingHorizontal: 12,
                    borderRadius: 18,
                    backgroundColor: t.colors.tealSoft,
                  }}>
                  <Text variant="callout" color="tealText">
                    {s}
                  </Text>
                </Pressable>
              ))}
            </View>
          ) : null}
        </View>
        <TextField
          label="Note (optional)"
          value={note}
          onChangeText={setNote}
          onFocus={() => setPadOpen(false)}
          placeholder="Add a note"
          multiline
        />
        {error ? (
          <Text variant="callout" color="redText" accessibilityRole="alert">
            {error}
          </Text>
        ) : null}
      </ScrollView>
      {padOpen ? (
        <AmountPad
          value={amount}
          currencies={padCurrencies}
          currency={currency}
          onCurrency={setCurrency}
          onChange={v => {
            setAmount(v);
            setError(null);
          }}
          onClose={() => setPadOpen(false)}
          onDone={v => {
            setAmount(v);
            setPadOpen(false);
            guideNext(current);
          }}
        />
      ) : (
        <View
          style={{
            flexDirection: 'row',
            gap: 10,
            padding: 16,
            paddingBottom: insets.bottom + 12,
            borderTopWidth: 1,
            borderTopColor: t.colors.line,
          }}>
          {isEdit ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Delete transaction"
              onPress={remove}
              style={{
                width: 52,
                borderRadius: t.radii.md,
                backgroundColor: t.colors.redSoft,
                alignItems: 'center',
                justifyContent: 'center',
              }}>
              <Icon name="trash" size={20} color={t.colors.redText} />
            </Pressable>
          ) : null}
          <Button
            label="Cancel"
            kind="secondary"
            onPress={() => nav.goBack()}
            style={{flex: 1}}
          />
          <Button
            label={
              upi
                ? `Pay with ${UPI_APP_NAMES[payApp]}`
                : isEdit
                ? 'Save changes'
                : 'Save'
            }
            onPress={upi ? pay : save}
            style={{flex: upi ? 2 : 1}}
          />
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
          guideNext({...current, categoryId: id});
        }}
      />
      <AccountSheet
        visible={sheet === 'acc'}
        title={kind === 'transfer' ? 'From account' : 'Account'}
        accounts={accounts.filter(a => !a.archived)}
        selectedId={accountId}
        onClose={() => setSheet(null)}
        onSelect={id => {
          setAccountId(id);
          setSheet(null);
          setError(null);
          guideNext({...current, accountId: id});
        }}
      />
      <AccountSheet
        visible={sheet === 'to'}
        title="To account"
        accounts={accounts.filter(a => !a.archived && a.id !== accountId)}
        selectedId={toAccountId}
        onClose={() => setSheet(null)}
        onSelect={id => {
          setToAccountId(id);
          setSheet(null);
        }}
      />
      <DateSheet
        visible={sheet === 'date'}
        day={day}
        weekStartDay={appSettings.weekStartDay}
        onClose={() => setSheet(null)}
        onSelect={d => {
          setDay(d);
          setSheet(null);
        }}
      />
    </KeyboardAvoidingView>
  );
}
