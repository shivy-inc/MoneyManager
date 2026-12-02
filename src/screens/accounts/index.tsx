import React, {useMemo, useState} from 'react';
import {Alert, Pressable, View} from 'react-native';
import {BottomSheet} from '~/components/BottomSheet';
import {Button} from '~/components/Button';
import {TextField} from '~/components/TextField';
import {minorToInput, parseAmount} from '~/domain';
import {Card} from '~/components/Card';
import {Icon} from '~/components/Icon';
import {IconTile} from '~/components/IconTile';
import {Screen} from '~/components/Screen';
import {SectionHeader} from '~/components/SectionHeader';
import {Text} from '~/components/Text';
import {useTheme} from '~/layout/ThemeProvider';
import {accountBalances, formatMoney} from '~/domain';
import {useData} from '~/stores/data';
import {getDb} from '~/db/client';
import {
  AnyDb,
  archiveAccount,
  countAccountUsage,
  deleteAccount,
} from '~/api/repo';

const GROUPS: {kind: string[]; title: string; icon: string}[] = [
  {kind: ['cash'], title: 'Cash', icon: 'wallet'},
  {kind: ['bank', 'savings'], title: 'Bank accounts', icon: 'dollar'},
  {kind: ['card'], title: 'Credit cards', icon: 'sheet'},
  {kind: ['other'], title: 'Other', icon: 'grid'},
];

export function AccountsScreen(): React.JSX.Element {
  const t = useTheme();
  const {accounts, transactions, saveAccount, reload} = useData();
  const [editing, setEditing] = useState<{id: number | null} | null>(null);
  const [name, setName] = useState('');
  const [kind, setKind] = useState<
    'cash' | 'bank' | 'card' | 'savings' | 'other'
  >('bank');
  const [opening, setOpening] = useState('');
  const [err, setErr] = useState<string | null>(null);
  const [editMode, setEditMode] = useState(false);
  const openEdit = (id: number | null) => {
    const a = accounts.find(x => x.id === id);
    setName(a?.name ?? '');
    setKind((a?.kind as typeof kind) ?? 'bank');
    setOpening(a ? minorToInput(a.openingMinor) : '');
    setErr(null);
    setEditing({id});
  };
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
    setEditing(null);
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
            setEditing(null);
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
            setEditing(null);
          },
        },
      ],
    );
  };
  const balances = useMemo(
    () => accountBalances(accounts, transactions),
    [accounts, transactions],
  );
  // Overall balance = every active account's remaining balance (cash, bank, cards) combined.
  const total = useMemo(
    () =>
      accounts
        .filter(a => !a.archived)
        .reduce((sum, a) => sum + (balances.get(a.id) ?? 0), 0),
    [accounts, balances],
  );
  return (
    <Screen>
      <View style={{flex: 1, padding: 16, gap: 12}}>
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}>
          <Text variant="title" accessibilityRole="header">
            Accounts
          </Text>
          <View style={{flexDirection: 'row'}}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={editMode ? 'Done editing' : 'Edit accounts'}
              accessibilityState={{selected: editMode}}
              onPress={() => setEditMode(!editMode)}
              style={{
                width: 44,
                height: 44,
                alignItems: 'center',
                justifyContent: 'center',
              }}>
              <Icon
                name={editMode ? 'check' : 'pencil'}
                size={20}
                color={editMode ? t.colors.tealText : t.colors.ink}
                strokeWidth={2.25}
              />
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Add account"
              onPress={() => openEdit(null)}
              style={{
                width: 44,
                height: 44,
                alignItems: 'center',
                justifyContent: 'center',
              }}>
              <Icon
                name="plus"
                size={22}
                color={t.colors.ink}
                strokeWidth={2.25}
              />
            </Pressable>
          </View>
        </View>
        <Card style={{padding: 16, gap: 6}}>
          <Text
            variant="micro"
            color="ink2"
            style={{textTransform: 'uppercase', letterSpacing: 0.6}}>
            Balance
          </Text>
          <Text variant="display" color={total < 0 ? 'redText' : 'ink'}>
            {formatMoney(total)}
          </Text>
        </Card>
        {accounts.length === 0 ? (
          <Text variant="callout" color="ink2">
            No accounts yet. Add one to start recording transactions.
          </Text>
        ) : null}
        {GROUPS.map(g => {
          const list = accounts.filter(
            a => !a.archived && g.kind.includes(a.kind),
          );
          if (!list.length) {
            return null;
          }
          return (
            <View key={g.title} style={{gap: 6}}>
              <SectionHeader title={g.title} />
              <Card style={{overflow: 'hidden'}}>
                {list.map((a, i) => {
                  const bal = balances.get(a.id) ?? 0;
                  return (
                    <Pressable
                      key={a.id}
                      accessibilityRole="button"
                      accessibilityLabel={`Edit ${a.name}`}
                      disabled={!editMode}
                      onPress={() => openEdit(a.id)}
                      style={{
                        flexDirection: 'row',
                        alignItems: 'center',
                        gap: 12,
                        padding: 14,
                        borderTopWidth: i ? 1 : 0,
                        borderTopColor: t.colors.line2,
                      }}>
                      <IconTile
                        icon={g.icon}
                        color={a.color ?? t.colors.teal}
                      />
                      <Text variant="bodyStrong" style={{flex: 1}}>
                        {a.name}
                      </Text>
                      <Text
                        variant="amount"
                        color={bal < 0 ? 'redText' : 'ink'}>
                        {formatMoney(bal)}
                      </Text>
                      {editMode ? (
                        <Icon
                          name="pencil"
                          size={18}
                          color={t.colors.tealText}
                          strokeWidth={2.25}
                        />
                      ) : null}
                    </Pressable>
                  );
                })}
              </Card>
            </View>
          );
        })}
      </View>
      <BottomSheet
        visible={editing !== null}
        title={editing?.id ? 'Edit account' : 'New account'}
        onClose={() => setEditing(null)}>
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
            {(
              [
                ['cash', 'Cash'],
                ['bank', 'Bank accounts'],
                ['card', 'Credit cards'],
                ['other', 'Other'],
              ] as const
            ).map(([k, label]) => (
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
    </Screen>
  );
}
