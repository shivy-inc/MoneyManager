import React, {useCallback, useEffect, useState} from 'react';
import {Alert, ScrollView, View} from 'react-native';
import {Card} from '~/components/Card';
import {Divider, ListRow} from '~/components/ListRow';
import {SectionHeader} from '~/components/SectionHeader';
import {Text} from '~/components/Text';
import {useToast} from '~/components/Toast';
import {useTheme} from '~/layout/ThemeProvider';
import {useNav} from '~/layout/useNav';
import {restoreSnapshot, snapshotJson} from '~/api/importer';
import {
  DeviceBackup,
  createBackup,
  deleteBackup,
  emailBackup,
  listBackups,
  restoreBackup,
} from '~/api/backups';
import {useDataPick} from '~/stores/data';

const kb = (n: number) => `${Math.max(1, Math.round(n / 1024))} KB`;
const when = (d: Date) =>
  d.toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });

export function BackupScreen(): React.JSX.Element {
  const t = useTheme();
  const nav = useNav();
  const toast = useToast();
  const {transactions, reload} = useDataPick('transactions', 'reload');
  const [backups, setBackups] = useState<DeviceBackup[]>([]);
  const [busy, setBusy] = useState(false);

  const refresh = useCallback(() => {
    listBackups().then(setBackups, () => setBackups([]));
  }, []);
  useEffect(refresh, [refresh]);

  const guard = async (fn: () => Promise<void>) => {
    setBusy(true);
    try {
      await fn();
    } catch (e) {
      Alert.alert(
        'Something went wrong',
        e instanceof Error ? e.message : String(e),
      );
    } finally {
      setBusy(false);
      refresh();
    }
  };

  const backUpNow = () =>
    guard(async () => {
      await createBackup();
      toast({message: 'Backup saved on this device'});
    });

  const emailNew = () =>
    guard(async () => {
      await emailBackup(await createBackup());
    });

  const restore = (b: DeviceBackup) =>
    Alert.alert(
      'Restore this backup?',
      `Everything in the app is replaced by the backup from ${when(
        b.createdAt,
      )}. You can undo right after.`,
      [
        {text: 'Cancel', style: 'cancel'},
        {
          text: 'Restore',
          style: 'destructive',
          onPress: () =>
            guard(async () => {
              const before = await snapshotJson();
              await restoreBackup(b);
              await reload();
              toast({
                message: 'Backup restored',
                action: 'Undo',
                durationMs: 8000,
                onAction: () => {
                  guard(async () => {
                    await restoreSnapshot(before);
                    await reload();
                  });
                },
              });
            }),
        },
      ],
    );

  const remove = (b: DeviceBackup) =>
    Alert.alert('Delete this backup?', when(b.createdAt), [
      {text: 'Cancel', style: 'cancel'},
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => guard(() => deleteBackup(b)),
      },
    ]);

  const open = (b: DeviceBackup) =>
    Alert.alert(when(b.createdAt), kb(b.size), [
      {text: 'Restore', onPress: () => restore(b)},
      {text: 'Email', onPress: () => guard(() => emailBackup(b))},
      {text: 'Delete', style: 'destructive', onPress: () => remove(b)},
      {text: 'Cancel', style: 'cancel'},
    ]);

  return (
    <ScrollView
      alwaysBounceVertical={false}
      style={{backgroundColor: t.colors.bg}}
      contentContainerStyle={{padding: 16, gap: 16, paddingBottom: 40}}>
      <Text variant="callout" color="ink2">
        Backups are full copies of your data ({transactions.length}{' '}
        transactions). Ones kept on this device are deleted if you remove the
        app, so email one to yourself now and then.
      </Text>
      <Card style={{overflow: 'hidden'}}>
        <ListRow
          icon="cloud"
          title={busy ? 'Working…' : 'Back up now'}
          subtitle="Save a copy on this device"
          onPress={busy ? undefined : backUpNow}
        />
        <Divider />
        <ListRow
          icon="mail"
          title="Email a backup"
          subtitle="Opens Mail with the backup attached"
          onPress={busy ? undefined : emailNew}
        />
        <Divider />
        <ListRow
          icon="restore"
          title="Restore from a file"
          subtitle="A backup saved from Mail or Files"
          onPress={() => nav.navigate('ImportExport')}
        />
      </Card>

      <View style={{gap: 6}}>
        <SectionHeader title={`On this device (${backups.length})`} />
        <Card style={{overflow: 'hidden'}}>
          {backups.length === 0 ? (
            <Text variant="callout" color="ink2" style={{padding: 14}}>
              No backups yet. Tap Back up now.
            </Text>
          ) : (
            backups.map((b, i) => (
              <React.Fragment key={b.name}>
                {i > 0 ? <Divider /> : null}
                <ListRow
                  icon="restore"
                  title={when(b.createdAt)}
                  subtitle={kb(b.size)}
                  onPress={busy ? undefined : () => open(b)}
                />
              </React.Fragment>
            ))
          )}
        </Card>
      </View>
    </ScrollView>
  );
}
