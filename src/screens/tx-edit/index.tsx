import React, {useMemo, useState} from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Linking,
  Platform,
  Pressable,
  ScrollView,
  Switch,
  TextInput,
  View,
} from 'react-native';
import {useRoute} from '@react-navigation/native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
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
  parseAmount,
  suggestDescriptions,
  todayLocal,
} from '~/domain';
import {useData} from '~/stores/data';
import {useScan} from '~/stores/scan';
import {UPI_SCHEMES, UpiApp, buildUpiLink, isUpiId} from '~/utils/upi';
import {AccountSheet, CategorySheet, DateSheet} from './pickers';

type Kind = 'expense' | 'income' | 'transfer';

export function TxEditScreen(): React.JSX.Element {
  const t = useTheme();
  const nav = useNav();
  const insets = useSafeAreaInsets();
  const toast = useToast();
  const params = (useRoute().params ?? {}) as {
    transactionId?: number;
    day?: string;
  };
  const {
    transactions,
    categories,
    accounts,
    appSettings,
    saveTransaction,
    deleteTransaction,
    undoDelete,
  } = useData();
  const existing = params.transactionId
    ? transactions.find(x => x.id === params.transactionId)
    : undefined;
  const isEdit = !!existing;

  const [kind, setKind] = useState<Kind>(existing?.type ?? 'expense');
  const [amount, setAmount] = useState(
    existing ? minorToInput(existing.amountMinor) : '',
  );
  const [description, setDescription] = useState(existing?.description ?? '');
  const [note, setNote] = useState(existing?.note ?? '');
  const [categoryId, setCategoryId] = useState<number | null>(
    existing?.categoryId ?? null,
  );
  const [accountId, setAccountId] = useState<number | null>(
    existing?.accountId ??
      transactions[0]?.accountId ??
      accounts[0]?.id ??
      null,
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
  const [upiId, setUpiId] = useState('');
  const [payee, setPayee] = useState<string | null>(null);
  const [installed, setInstalled] = useState<Record<UpiApp, boolean>>({
    phonepe: false,
    paytm: false,
  });
  const scanned = useScan(s => s.result);
  const clearScan = useScan(s => s.setResult);

  React.useEffect(() => {
    (['phonepe', 'paytm'] as UpiApp[]).forEach(app =>
      Linking.canOpenURL(`${UPI_SCHEMES[app]}://`)
        .then(ok => setInstalled(p => ({...p, [app]: ok})))
        .catch(() => {}),
    );
  }, []);
  React.useEffect(() => {
    if (scanned) {
      setUpiId(scanned.pa);
      setPayee(scanned.pn);
      if (scanned.am && !amount) {
        setAmount(minorToInput(scanned.am));
      }
      if (scanned.tn && !description) {
        setDescription(scanned.tn);
      }
      clearScan(null);
    }
  }, [scanned, amount, description, clearScan]);

  const pay = async (app: UpiApp) => {
    const minor = parseAmount(amount);
    if (!minor) {
      return setError('Enter an amount before paying.');
    }
    if (!isUpiId(upiId)) {
      return setError(
        'Scan a UPI QR code or enter a valid UPI ID to pre-fill the payment.',
      );
    }
    try {
      await Linking.openURL(
        buildUpiLink(app, {
          pa: upiId,
          pn: payee,
          amountMinor: minor,
          note: description,
        }),
      );
    } catch {
      setError(`Could not open ${app === 'phonepe' ? 'PhonePe' : 'Paytm'}.`);
    }
  };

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

  const save = async () => {
    const minor = parseAmount(amount);
    if (!minor) {
      return setError('Enter an amount greater than zero.');
    }
    if (accountId === null) {
      return setError('Choose an account.');
    }
    if (kind === 'transfer') {
      if (toAccountId === null || toAccountId === accountId) {
        return setError('Choose two different accounts.');
      }
    } else if (categoryId === null) {
      return setError('Choose a category.');
    }
    await saveTransaction(existing?.id ?? null, {
      type: kind,
      amountMinor: minor,
      description,
      note,
      categoryId: kind === 'transfer' ? null : categoryId,
      accountId,
      toAccountId: kind === 'transfer' ? toAccountId : null,
      day,
      repeat: repeat && !isEdit ? {every, endDate: null} : null,
    });
    nav.goBack();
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
          {isEdit ? 'Edit transaction' : 'New transaction'}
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
        <Segmented
          value={kind}
          onChange={changeKind}
          options={[
            {value: 'income', label: 'Income'},
            {value: 'expense', label: 'Expense'},
            {value: 'transfer', label: 'Transfer'},
          ]}
        />
        <View style={{flexDirection: 'row', gap: 10, alignItems: 'flex-end'}}>
          <View style={{flex: 1, gap: 6}}>
            <Text variant="caption" color="ink2">
              Date
            </Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Date: ${longDayLabel(day)}`}
              onPress={() => setSheet('date')}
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
          {!isEdit ? (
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
        {repeat && !isEdit ? (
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
        <View style={{gap: 6}}>
          <Text variant="caption" color="ink2">
            Amount
          </Text>
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              minHeight: 56,
              paddingHorizontal: 12,
              backgroundColor: t.colors.surface,
              borderWidth: 1.5,
              borderColor:
                error && !parseAmount(amount) ? t.colors.red : t.colors.teal,
              borderRadius: t.radii.md,
              gap: 8,
            }}>
            <Text variant="headline" color="ink2">
              ₹
            </Text>
            <TextInput
              accessibilityLabel="Amount"
              keyboardType="decimal-pad"
              placeholder="0.00"
              placeholderTextColor={t.colors.ink3}
              value={amount}
              onChangeText={v => {
                setAmount(v);
                setError(null);
              }}
              style={[
                t.typography.display,
                {
                  flex: 1,
                  color: kind === 'income' ? t.colors.blue : t.colors.ink,
                  fontVariant: ['tabular-nums'],
                },
              ]}
            />
            <Text variant="caption" color="ink2">
              {appSettings.currency}
            </Text>
          </View>
        </View>
        <View>
          <TextField
            label="Description"
            value={description}
            onChangeText={setDescription}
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
        {kind !== 'transfer'
          ? field(
              'Category',
              cat?.name ?? '',
              () => setSheet('cat'),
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
          () => setSheet('acc'),
        )}
        {kind === 'transfer'
          ? field('To account', toAcc?.name ?? '', () => setSheet('to'))
          : null}
        <TextField
          label="Note (optional)"
          value={note}
          onChangeText={setNote}
          placeholder="Add a note"
          multiline
        />
        {kind === 'expense' ? (
          <View
            style={{
              backgroundColor: t.colors.surface,
              borderRadius: t.radii.md,
              borderWidth: 1,
              borderColor: t.colors.line,
              padding: 12,
              gap: 10,
            }}>
            <Text variant="bodyStrong">Pay with UPI</Text>
            <TextField
              label="Pay to (UPI ID)"
              value={upiId}
              onChangeText={v => {
                setUpiId(v);
                setPayee(null);
              }}
              autoCapitalize="none"
              autoCorrect={false}
              placeholder="name@bank"
            />
            {payee ? (
              <Text variant="footnote" color="ink2">
                Payee: {payee}
              </Text>
            ) : null}
            <Button
              label="Scan QR code"
              kind="secondary"
              onPress={() => nav.navigate('ScanQr')}
            />
            <View style={{flexDirection: 'row', gap: 10}}>
              {installed.phonepe ? (
                <Button
                  label="Pay with PhonePe"
                  onPress={() => pay('phonepe')}
                  style={{flex: 1}}
                />
              ) : null}
              {installed.paytm ? (
                <Button
                  label="Pay with Paytm"
                  onPress={() => pay('paytm')}
                  style={{flex: 1}}
                />
              ) : null}
            </View>
            {!installed.phonepe && !installed.paytm ? (
              <Text variant="footnote" color="ink2">
                PhonePe or Paytm isn't installed. Payment buttons appear when
                one is.
              </Text>
            ) : null}
            <Text variant="footnote" color="ink2">
              The payment app can't tell us if you paid. Tap Save yourself
              afterwards.
            </Text>
          </View>
        ) : null}
        {error ? (
          <Text variant="callout" color="redText" accessibilityRole="alert">
            {error}
          </Text>
        ) : null}
      </ScrollView>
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
          label={isEdit ? 'Save changes' : 'Save'}
          onPress={save}
          style={{flex: 1}}
        />
      </View>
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
        accounts={accounts.filter(a => !a.archived)}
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
