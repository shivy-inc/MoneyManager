import React, {useState} from 'react';
import {Alert, ScrollView, View} from 'react-native';
import {Button} from '~/components/Button';
import {Card} from '~/components/Card';
import {Divider, ListRow} from '~/components/ListRow';
import {SectionHeader} from '~/components/SectionHeader';
import {Text} from '~/components/Text';
import {useToast} from '~/components/Toast';
import {useTheme} from '~/layout/ThemeProvider';
import {
  ParsedImport,
  mergeImport,
  pickAndParse,
  previewImport,
  replaceImport,
  restoreSnapshot,
  shareCsv,
  shareJsonBackup,
  snapshotJson,
} from '~/api/importer';
import type {ImportPreview} from '~/import/realbyte';
import {useDataPick} from '~/stores/data';

export function ImportExportScreen(): React.JSX.Element {
  const t = useTheme();
  const toast = useToast();
  const {transactions, reload, resetAll} = useDataPick(
    'transactions',
    'reload',
    'resetAll',
  );
  const [parsed, setParsed] = useState<ParsedImport | null>(null);
  const [preview, setPreview] = useState<ImportPreview | null>(null);
  const [busy, setBusy] = useState(false);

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
    }
  };

  const choose = () =>
    guard(async () => {
      const p = await pickAndParse();
      if (!p) {
        return;
      }
      setParsed(p);
      setPreview(p.bundle ? await previewImport(p.bundle) : null);
    });

  const run = (mode: 'merge' | 'replace') =>
    guard(async () => {
      if (!parsed?.bundle) {
        return;
      }
      const before = await snapshotJson();
      const res =
        mode === 'merge'
          ? await mergeImport(parsed.bundle)
          : await replaceImport(parsed.bundle);
      await reload();
      setParsed(null);
      setPreview(null);
      const n = res.added.transactions;
      toast({
        message: `${n} transaction${n === 1 ? '' : 's'} imported`,
        action: 'Undo',
        durationMs: 8000,
        onAction: () => {
          guard(async () => {
            await restoreSnapshot(before);
            await reload();
          });
        },
      });
    });

  const confirmReplace = () =>
    Alert.alert(
      'Replace all data?',
      'Everything currently in the app is replaced by the file. You can undo right after.',
      [
        {text: 'Cancel', style: 'cancel'},
        {
          text: 'Replace all',
          style: 'destructive',
          onPress: () => run('replace'),
        },
      ],
    );

  const confirmReset = () =>
    Alert.alert(
      'Reset all data?',
      'This deletes every transaction, category, account and setting on this device. You can undo right after.',
      [
        {text: 'Cancel', style: 'cancel'},
        {
          text: 'Reset all data',
          style: 'destructive',
          onPress: () =>
            guard(async () => {
              const before = await snapshotJson();
              await resetAll();
              toast({
                message: 'All data deleted',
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

  const errors = parsed?.issues.filter(i => i.level === 'error') ?? [];
  const warnings = parsed?.issues.filter(i => i.level === 'warning') ?? [];

  const stat = (label: string, value: number, bg?: string) => (
    <View
      style={{
        flex: 1,
        padding: 12,
        borderRadius: t.radii.md,
        backgroundColor: bg ?? t.colors.surface2,
        gap: 2,
      }}>
      <Text variant="micro" color="ink2" style={{textTransform: 'uppercase'}}>
        {label}
      </Text>
      <Text variant="title">{value}</Text>
    </View>
  );

  return (
    <ScrollView
      alwaysBounceVertical={false}
      style={{backgroundColor: t.colors.bg}}
      contentContainerStyle={{padding: 16, gap: 16, paddingBottom: 40}}>
      <View style={{gap: 6}}>
        <SectionHeader title="Export" />
        <Card style={{overflow: 'hidden'}}>
          <ListRow
            icon="cloud"
            title="JSON backup"
            subtitle={`Everything · ${transactions.length} transactions`}
            value=".json"
            onPress={() => guard(shareJsonBackup)}
          />
          <Divider />
          <ListRow
            icon="sheet"
            title="CSV spreadsheet"
            subtitle="Transactions only"
            value=".csv"
            onPress={() => guard(shareCsv)}
          />
        </Card>
      </View>

      <View style={{gap: 6}}>
        <SectionHeader title="Import" />
        <Card style={{padding: 14, gap: 12}}>
          {!parsed ? (
            <>
              <Text variant="bodyStrong">
                Restore a backup or add transactions
              </Text>
              <Text variant="callout" color="ink2">
                Choose a Money Manager JSON backup, or a Realbyte Money Manager
                .sqlite / .mmbak file.
              </Text>
              <Button
                label={busy ? 'Working…' : 'Choose a file'}
                onPress={choose}
                disabled={busy}
              />
            </>
          ) : (
            <>
              <View
                style={{flexDirection: 'row', alignItems: 'center', gap: 10}}>
                <View style={{flex: 1}}>
                  <Text variant="bodyStrong" numberOfLines={1}>
                    {parsed.fileName}
                  </Text>
                  <Text variant="footnote" color="ink2">
                    {parsed.kind === 'realbyte'
                      ? 'Realbyte Money Manager'
                      : 'Money Manager backup'}
                    {parsed.size
                      ? ` · ${Math.max(1, Math.round(parsed.size / 1024))} KB`
                      : ''}
                    {parsed.exportedAt
                      ? ` · exported ${parsed.exportedAt.slice(0, 10)}`
                      : ''}
                  </Text>
                </View>
                <Button
                  label="Change"
                  kind="ghost"
                  onPress={choose}
                  disabled={busy}
                />
              </View>
              {errors.length > 0 ? (
                <View style={{gap: 4}} accessibilityRole="alert">
                  {errors.slice(0, 5).map((e, i) => (
                    <Text key={i} variant="callout" color="redText">
                      {e.message}
                    </Text>
                  ))}
                </View>
              ) : null}
              {preview ? (
                <>
                  <View style={{flexDirection: 'row', gap: 8}}>
                    {stat('In file', preview.incoming.transactions)}
                    {stat('New', preview.newTransactions, t.colors.tealSoft)}
                    {stat('Duplicates', preview.duplicateTransactions)}
                  </View>
                  <Text variant="footnote" color="ink2">
                    {preview.incoming.accounts} accounts ·{' '}
                    {preview.incoming.categories} categories ·{' '}
                    {preview.incoming.recurrences} repeats
                    {warnings.length
                      ? ` · ${warnings.length} warning${
                          warnings.length === 1 ? '' : 's'
                        }`
                      : ''}
                  </Text>
                  <Button
                    label={`Merge ${preview.newTransactions} new`}
                    onPress={() => run('merge')}
                    disabled={busy}
                  />
                  <Button
                    label="Replace all"
                    kind="secondary"
                    onPress={confirmReplace}
                    disabled={busy}
                  />
                </>
              ) : null}
              <Button
                label="Cancel"
                kind="ghost"
                onPress={() => {
                  setParsed(null);
                  setPreview(null);
                }}
              />
            </>
          )}
        </Card>
      </View>

      <View style={{gap: 6}}>
        <SectionHeader title="Danger zone" />
        <Card style={{overflow: 'hidden'}}>
          <ListRow
            icon="trash"
            title="Reset all data"
            subtitle="Export a JSON backup first"
            destructive
            onPress={confirmReset}
          />
        </Card>
      </View>
    </ScrollView>
  );
}
