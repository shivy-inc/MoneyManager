import React from 'react';
import {Alert, ScrollView} from 'react-native';
import {Card} from '~/components/Card';
import {Divider, ListRow} from '~/components/ListRow';
import {Text} from '~/components/Text';
import {useToast} from '~/components/Toast';
import {useTheme} from '~/layout/ThemeProvider';
import {useNav} from '~/layout/useNav';
import {restoreSnapshot, snapshotJson} from '~/api/importer';
import {useData} from '~/stores/data';

/** Export rows live in Import & export (plan gap 3); Backup keeps restore + reset. */
export function BackupScreen(): React.JSX.Element {
  const t = useTheme();
  const nav = useNav();
  const toast = useToast();
  const {transactions, accounts, categories, resetAll, reload} = useData();

  const reset = () =>
    Alert.alert(
      'Reset all data?',
      'This deletes every transaction, category, account and setting on this device. You can undo right after.',
      [
        {text: 'Cancel', style: 'cancel'},
        {
          text: 'Reset all data',
          style: 'destructive',
          onPress: async () => {
            const before = await snapshotJson();
            await resetAll();
            toast({
              message: 'All data deleted',
              action: 'Undo',
              durationMs: 8000,
              onAction: async () => {
                await restoreSnapshot(before);
                await reload();
              },
            });
          },
        },
      ],
    );

  return (
    <ScrollView
      alwaysBounceVertical={false}
      style={{backgroundColor: t.colors.bg}}
      contentContainerStyle={{padding: 16, gap: 16}}>
      <Text variant="callout" color="ink2">
        Your data lives only on this device: {transactions.length} transactions,{' '}
        {accounts.length} accounts, {categories.length} categories. Export a
        backup from Import &amp; export to keep a copy.
      </Text>
      <Card style={{overflow: 'hidden'}}>
        <ListRow
          icon="restore"
          title="Restore or import a file"
          onPress={() => nav.navigate('ImportExport')}
        />
        <Divider />
        <ListRow
          icon="trash"
          title="Reset all data"
          destructive
          onPress={reset}
        />
      </Card>
    </ScrollView>
  );
}
