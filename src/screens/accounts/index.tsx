import React, {useMemo, useState} from 'react';
import {Pressable, View} from 'react-native';
import {Card} from '~/components/Card';
import {Icon} from '~/components/Icon';
import {IconTile} from '~/components/IconTile';
import {Screen} from '~/components/Screen';
import {SectionHeader} from '~/components/SectionHeader';
import {Text} from '~/components/Text';
import {useTheme} from '~/layout/ThemeProvider';
import {accountBalances, formatMoney} from '~/domain';
import {useDataPick} from '~/stores/data';
import {ACCOUNT_GROUPS} from '~/constants/accountGroups';
import {AccountEditSheet} from './AccountEditSheet';

export function AccountsScreen(): React.JSX.Element {
  const t = useTheme();
  const {accounts, transactions} = useDataPick('accounts', 'transactions');
  const [editing, setEditing] = useState<{id: number | null} | null>(null);
  const [editMode, setEditMode] = useState(false);
  const openEdit = (id: number | null) => setEditing({id});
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
        {ACCOUNT_GROUPS.map(g => {
          const list = accounts.filter(
            a => !a.archived && g.kinds.includes(a.kind),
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
      <AccountEditSheet editing={editing} onClose={() => setEditing(null)} />
    </Screen>
  );
}
