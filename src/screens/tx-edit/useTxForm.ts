import {useMemo, useState} from 'react';
import {Alert, Keyboard, Linking} from 'react-native';
import {useRoute} from '@react-navigation/native';
import type {TxType} from '~/domain';
import {useToast} from '~/components/Toast';
import {useNav} from '~/layout/useNav';
import {
  minorToInput,
  entryRate,
  padCurrencyList,
  positiveAmount,
  toMain,
  suggestDescriptions,
  todayLocal,
} from '~/domain';
import {useDataPick} from '~/stores/data';
import {UPI_APP_NAMES, UpiApp, UpiPayee, buildUpiLink} from '~/utils/upi';
import {Sheet, TxFormPicks, nextStep, validateTx} from './logic';

/** State and actions of the transaction form; the screen only lays it out. */
export function useTxForm() {
  const nav = useNav();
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
  } = useDataPick(
    'transactions',
    'categories',
    'accounts',
    'appSettings',
    'saveTransaction',
    'deleteTransaction',
    'undoDelete',
    'upiPayees',
    'rememberUpiPayee',
  );
  const existing = params.transactionId
    ? transactions.find(x => x.id === params.transactionId)
    : undefined;
  const isEdit = !!existing;

  const [kind, setKind] = useState<TxType>(existing?.type ?? 'expense');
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
  const [sheet, setSheet] = useState<Sheet | null>(null);
  const [error, setError] = useState<string | null>(null);
  // New entries start on the keypad; scanned codes with an amount and edits don't.
  const [padOpen, setPadOpen] = useState(!existing && !upi?.am);
  const openPad = () => {
    Keyboard.dismiss();
    setSheet(null);
    setPadOpen(true);
  };
  const openSheet = (s: Sheet) => {
    setPadOpen(false);
    setSheet(s);
  };
  /**
   * New entries are guided: amount → category → account (→ to account).
   * Called after a step finishes; opens the first thing still missing.
   * The short delay lets the closing sheet finish before the next one opens.
   */
  const guideNext = (picks: TxFormPicks) => {
    const next = isEdit ? null : nextStep(kind, picks);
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
  const changeKind = (k: TxType) => {
    setKind(k);
    if (k !== 'transfer' && cat && cat.type !== k) {
      setCategoryId(null);
    }
  };

  /** The amount in paise and account when the form is complete, else shows an error. */
  const validate = () => {
    const r = validateTx(kind, amount, current);
    if ('error' in r) {
      setError(r.error);
      return null;
    }
    return r;
  };

  /** Rate to main: the entry's own rate when editing in its currency, else the current one. */
  const rate = entryRate(currency, main, appSettings.subCurrencies, existing);
  const typed = positiveAmount(amount);
  const converted =
    currency !== main && typed !== null && rate !== null
      ? toMain(typed, rate)
      : null;
  // Pad shows the main currency plus sub currencies (and this entry's own, if since removed).
  const padCurrencies = upi
    ? [main]
    : padCurrencyList(main, appSettings.subCurrencies, currency);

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
    const ok = validate();
    if (!ok) {
      return;
    }
    await persist(ok.minor, ok.accountId);
    nav.goBack();
  };

  /** Save the expense, remember the payee's category/description/note, then hand off to the UPI app. */
  const pay = async () => {
    const ok = validate();
    if (!ok || !upi) {
      return;
    }
    const {minor, accountId: account} = ok;
    const link = buildUpiLink(payApp, {
      pa: upi.pa,
      pn: upi.pn,
      amountMinor: minor,
      note: upi.tn,
      extra: upi.extra,
    });
    const canOpen = await Linking.canOpenURL(link).catch(() => false);
    if (!canOpen) {
      Alert.alert(
        `${UPI_APP_NAMES[payApp]} isn't installed`,
        'Pick another app, or change your payment apps in More › Payment apps.',
      );
      return;
    }
    await persist(minor, account);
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

  return {
    nav,
    upi,
    categories,
    accounts,
    appSettings,
    isEdit,
    kind,
    main,
    currency,
    setCurrency,
    amount,
    setAmount,
    description,
    setDescription,
    note,
    setNote,
    categoryId,
    setCategoryId,
    payApp,
    setPayApp,
    accountId,
    setAccountId,
    toAccountId,
    setToAccountId,
    day,
    setDay,
    repeat,
    setRepeat,
    every,
    setEvery,
    sheet,
    setSheet,
    error,
    setError,
    padOpen,
    setPadOpen,
    openPad,
    openSheet,
    guideNext,
    current,
    cat,
    parent,
    acc,
    toAcc,
    suggestions,
    pickSuggestion,
    changeKind,
    rate,
    converted,
    padCurrencies,
    save,
    pay,
    remove,
  };
}
