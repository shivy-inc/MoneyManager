import React from 'react';
import {KeyboardAvoidingView, Platform, ScrollView, View} from 'react-native';
import {AmountField} from '~/components/AmountField';
import {AmountPad} from '~/components/AmountPad';
import {MonthStepper} from '~/components/MonthStepper';
import {PickerField} from '~/components/PickerField';
import {IconTile} from '~/components/IconTile';
import {FormFooter} from '~/components/FormFooter';
import {FormHeader} from '~/components/FormHeader';
import {SuggestionChips} from '~/components/SuggestionChips';
import {TxTypeTabs} from '~/components/TxTypeTabs';
import {Text} from '~/components/Text';
import {TextField} from '~/components/TextField';
import {useTheme} from '~/layout/ThemeProvider';
import {positiveAmount, currencyInfo, formatMoney, formatRate} from '~/domain';
import {UPI_APP_NAMES} from '~/utils/upi';
import {FormSheets} from './FormSheets';
import {useTxForm} from './useTxForm';
import {DateRepeatRow} from './DateRepeatRow';
import {UpiPayCard} from './UpiPayCard';

export function TxEditScreen(): React.JSX.Element {
  const t = useTheme();
  const {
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
  } = useTxForm();

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={{flex: 1, backgroundColor: t.colors.bg}}>
      <FormHeader
        title={isEdit ? 'Edit transaction' : upi ? 'Pay' : 'New transaction'}
        onClose={() => nav.goBack()}
      />
      <ScrollView
        alwaysBounceVertical={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{padding: 16, gap: 14, paddingBottom: 24}}>
        {upi ? (
          <UpiPayCard
            upi={upi}
            apps={appSettings.paymentApps}
            app={payApp}
            onApp={setPayApp}
          />
        ) : (
          <TxTypeTabs value={kind} onChange={changeKind} />
        )}
        <DateRepeatRow
          day={day}
          onPressDate={() => openSheet('date')}
          showRepeat={!isEdit && !upi}
          repeat={repeat}
          onRepeat={setRepeat}
        />
        {repeat && !isEdit && !upi ? (
          <MonthStepper every={every} onChange={setEvery} />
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
          invalid={!!error && !positiveAmount(amount)}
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
                  color={cat.color ?? t.colors.teal}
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
        <View>
          <TextField
            label="Description"
            value={description}
            onChangeText={setDescription}
            onFocus={() => setPadOpen(false)}
            placeholder="What was it for?"
          />
          <SuggestionChips items={suggestions} onPick={pickSuggestion} />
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
        <FormFooter
          onDelete={isEdit ? remove : undefined}
          deleteLabel="Delete transaction"
          onCancel={() => nav.goBack()}
          submitLabel={
            upi
              ? `Pay with ${UPI_APP_NAMES[payApp]}`
              : isEdit
              ? 'Save changes'
              : 'Save'
          }
          onSubmit={upi ? pay : save}
          wideSubmit={!!upi}
        />
      )}
      <FormSheets
        sheet={sheet}
        onClose={() => setSheet(null)}
        kind={kind}
        categories={categories}
        accounts={accounts}
        categoryId={categoryId}
        accountId={accountId}
        toAccountId={toAccountId}
        day={day}
        weekStartDay={appSettings.weekStartDay}
        onCategory={id => {
          setCategoryId(id);
          setSheet(null);
          setError(null);
          guideNext({...current, categoryId: id});
        }}
        onAccount={id => {
          setAccountId(id);
          setSheet(null);
          setError(null);
          guideNext({...current, accountId: id});
        }}
        onToAccount={id => {
          setToAccountId(id);
          setSheet(null);
        }}
        onDay={d => {
          setDay(d);
          setSheet(null);
        }}
      />
    </KeyboardAvoidingView>
  );
}
