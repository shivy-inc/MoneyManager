import React, {useState} from 'react';
import {Alert, Pressable, View} from 'react-native';
import {BottomSheet} from '~/components/BottomSheet';
import {Button} from '~/components/Button';
import {TextField} from '~/components/TextField';
import {minorToInput, parseAmount} from '~/domain';
import {Text} from '~/components/Text';
import {useTheme} from '~/layout/ThemeProvider';
import {useDataPick} from '~/stores/data';
import {getDb} from '~/db/client';
import {
  AnyDb,
  archiveAccount,
  countAccountUsage,
  deleteAccount,
} from '~/api/repo';
import {ACCOUNT_GROUPS} from '~/constants/accountGroups';

/** New / edit account form. `editing` null = closed; `{id: null}` = new account. */
export function AccountEditSheet({
  editing,
  onClose,
}: {
  editing: {id: number | null} | null;
  onClose: () => void;
}): React.JSX.Element {
  const t = useTheme();
  const {accounts, saveAccount, reload} = useDataPick(
    'accounts',
    'saveAccount',
    'reload',
  );
  const [name, setName] = useState('');
  const [kind, setKind] = useState<
    'cash' | 'bank' | 'card' | 'savings' | 'other'
  >('bank');
  const [opening, setOpening] = useState('');
  const [err, setErr] = useState<string | null>(null);
  // Load the form whenever the sheet opens for an account (or a new one).
  React.useEffect(() => {
    if (!editing) {
      return;
    }
    const id = editing.id;
    const a = accounts.find(x => x.id === id);
    setName(a?.name ?? '');
    setKind((a?.kind as typeof kind) ?? 'bank');
    setOpening(a ? minorToInput(a.openingMinor) : '');
    setErr(null);
  }, [editing, accounts]);
  const saveEdit = async () => {
    const minor = opening.trim() ? parseAmount(opening.replace(/^-/, '')) : 0;
    if (!name.trim() || minor === null) {
      return setErr('Enter a name and a valid opening balance.');
    }
    const signed = opening.trim().startsWith('-') ? -minor : minor;
    await saveAccount(editing?.id ?? null, {
      name: name.trim(),
      kind,
      openingMinor: signed,
    });
    onClose();
  };
  const removeAccount = async () => {
    const id = editing?.id;
    if (!id) {
      return;
    }
    const db = getDb() as unknown as AnyDb;
    const used = await countAccountUsage(db, id);
    if (used.transactions === 0 && used.repeats === 0) {
      Alert.alert(`Delete ${name}?`, 'This account has no transactions.', [
        {text: 'Cancel', style: 'cancel'},
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            await deleteAccount(db, id);
            await reload();
            onClose();
          },
        },
      ]);
      return;
    }
    const parts = [
      used.transactions
        ? `${used.transactions} transaction${
            used.transactions === 1 ? '' : 's'
          }`
        : '',
      used.repeats
        ? `${used.repeats} repeat${used.repeats === 1 ? '' : 's'}`
        : '',
    ].filter(Boolean);
    Alert.alert(
      `Archive ${name}?`,
      `This account has ${parts.join(
        ' and ',
      )}, so it can't be deleted. Archiving hides it from Accounts, pickers and the balance. Its transactions stay in your history.`,
      [
        {text: 'Cancel', style: 'cancel'},
        {
          text: 'Archive',
          style: 'destructive',
          onPress: async () => {
            await archiveAccount(db, id);
            await reload();
            onClose();
          },
        },
      ],
    );
  };
  return (
    <BottomSheet
      visible={editing !== null}
      title={editing?.id ? 'Edit account' : 'New account'}
      onClose={() => onClose()}>
      <View style={{padding: 16, gap: 12}}>
        <TextField
          label="Name"
          value={name}
          onChangeText={setName}
          placeholder="e.g. HDFC savings"
        />
        <Text variant="caption" color="ink2">
          Group
        </Text>
        <View style={{flexDirection: 'row', flexWrap: 'wrap', gap: 8}}>
          {ACCOUNT_GROUPS.map(({kinds: [k], title: label}) => (
            <Pressable
              key={k}
              accessibilityRole="button"
              accessibilityState={{
                selected: kind === k || (k === 'bank' && kind === 'savings'),
              }}
              onPress={() => setKind(k)}
              style={{
                minHeight: 40,
                paddingHorizontal: 14,
                borderRadius: 20,
                justifyContent: 'center',
                backgroundColor:
                  kind === k ? t.colors.tealSoft : t.colors.surface2,
                borderWidth: 1,
                borderColor: kind === k ? t.colors.teal : t.colors.line,
              }}>
              <Text variant="callout" color={kind === k ? 'tealText' : 'ink'}>
                {label}
              </Text>
            </Pressable>
          ))}
        </View>
        <TextField
          label="Opening balance"
          value={opening}
          onChangeText={setOpening}
          keyboardType="numbers-and-punctuation"
          placeholder="0"
        />
        {err ? (
          <Text variant="callout" color="redText">
            {err}
          </Text>
        ) : null}
        <View style={{flexDirection: 'row', gap: 10}}>
          {editing?.id ? (
            <Button
              label="Delete"
              kind="secondary"
              onPress={removeAccount}
              style={{flex: 1}}
            />
          ) : null}
          <Button label="Save" onPress={saveEdit} style={{flex: 1}} />
        </View>
      </View>
    </BottomSheet>
  );
}
