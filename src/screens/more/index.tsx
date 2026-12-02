import React, {useState} from 'react';
import {ScrollView, Switch, View} from 'react-native';
import {BottomSheet} from '~/components/BottomSheet';
import {Card} from '~/components/Card';
import {Divider, ListRow} from '~/components/ListRow';
import {Screen} from '~/components/Screen';
import {Segmented} from '~/components/Segmented';
import {SectionHeader} from '~/components/SectionHeader';
import {Text} from '~/components/Text';
import {useTheme} from '~/layout/ThemeProvider';
import {useNav} from '~/layout/useNav';
import {formatMoney} from '~/domain';
import {useDataPick} from '~/stores/data';
import {UPI_APP_NAMES} from '~/utils/upi';
import {
  authenticate,
  canAuthenticate,
  cancelDailyReminder,
  deviceAvailable,
  scheduleDailyReminder,
} from '~/utils/device';
import {Alert} from 'react-native';
import {ReminderSheet} from './ReminderSheet';

export function MoreScreen(): React.JSX.Element {
  const t = useTheme();
  const nav = useNav();
  const {appSettings, setSetting} = useDataPick('appSettings', 'setSetting');
  const [themeOpen, setThemeOpen] = useState(false);
  const [reminderOpen, setReminderOpen] = useState(false);

  const togglePasscode = async (on: boolean) => {
    if (on) {
      if (!(await canAuthenticate())) {
        return Alert.alert(
          'Passcode unavailable',
          deviceAvailable
            ? 'Set a device passcode or Face ID in iOS Settings first.'
            : 'Device authentication is not available in this build.',
        );
      }
      if (!(await authenticate('Turn on app lock'))) {
        return;
      }
    }
    await setSetting('passcodeEnabled', on ? '1' : '0');
  };
  const setReminder = async (time: string | null) => {
    if (time) {
      const ok = await scheduleDailyReminder(time);
      if (!ok) {
        Alert.alert(
          'Reminder not scheduled',
          'Allow notifications for Money Manager in iOS Settings.',
        );
        return;
      }
      await setSetting('reminderTime', time);
    } else {
      await cancelDailyReminder();
      await setSetting('reminderTime', null);
    }
  };

  const group = (title: string, rows: React.ReactNode[]) => (
    <View style={{gap: 6}}>
      <SectionHeader title={title} />
      <Card style={{overflow: 'hidden'}}>
        {rows.map((r, i) => (
          <View key={i}>
            {i ? <Divider /> : null}
            {r}
          </View>
        ))}
      </Card>
    </View>
  );

  return (
    <Screen>
      <ScrollView
        alwaysBounceVertical={false}
        contentContainerStyle={{padding: 16, gap: 16, paddingBottom: 32}}>
        <Text variant="title" accessibilityRole="header">
          More
        </Text>
        {group('Manage', [
          <ListRow
            key="c"
            icon="tag"
            title="Categories"
            onPress={() => nav.navigate('Categories')}
          />,
          <ListRow
            key="r"
            icon="repeat"
            title="Repeats"
            onPress={() => nav.navigate('Repeats')}
          />,
        ])}
        {group('Preferences', [
          <ListRow
            key="ts"
            icon="sliders"
            title="Transaction settings"
            onPress={() => nav.navigate('TransactionSettings')}
          />,
          <ListRow
            key="b"
            icon="dollar"
            title="Monthly budget"
            value={
              appSettings.monthlyBudgetMinor
                ? formatMoney(appSettings.monthlyBudgetMinor, {trimZeros: true})
                : 'Not set'
            }
            onPress={() => nav.navigate('TransactionSettings')}
          />,
          <ListRow
            key="pay"
            icon="phone"
            title="Payment apps"
            value={UPI_APP_NAMES[appSettings.defaultPaymentApp]}
            onPress={() => nav.navigate('PaymentApps')}
          />,
          <ListRow
            key="cur"
            icon="dollar"
            title="Currencies"
            value={
              appSettings.subCurrencies.length
                ? `${appSettings.currency} + ${appSettings.subCurrencies.length}`
                : appSettings.currency
            }
            onPress={() => nav.navigate('Currencies')}
          />,
          <ListRow
            key="th"
            icon="sun"
            title="Theme"
            value={
              appSettings.theme[0].toUpperCase() + appSettings.theme.slice(1)
            }
            onPress={() => setThemeOpen(true)}
          />,
          <ListRow
            key="rem"
            icon="bell"
            title="Daily reminder"
            value={appSettings.reminderTime ?? 'Off'}
            onPress={() => setReminderOpen(true)}
          />,
          <ListRow
            key="pc"
            icon="lock"
            title="Passcode"
            subtitle="Face ID or device passcode"
            chevron={false}
            right={
              <Switch
                accessibilityLabel="Passcode"
                value={appSettings.passcodeEnabled}
                onValueChange={togglePasscode}
                trackColor={{true: t.colors.primary, false: t.colors.line}}
              />
            }
          />,
        ])}
        {group('Data', [
          <ListRow
            key="bk"
            icon="cloud"
            title="Backup & restore"
            onPress={() => nav.navigate('Backup')}
          />,
          <ListRow
            key="ie"
            icon="up"
            title="Import & export"
            onPress={() => nav.navigate('ImportExport')}
          />,
        ])}
        <Text variant="footnote" color="ink3" style={{textAlign: 'center'}}>
          Money Manager 0.1.0{__DEV__ ? ' · dev build' : ''}
        </Text>
      </ScrollView>
      <BottomSheet
        visible={themeOpen}
        title="Theme"
        onClose={() => setThemeOpen(false)}
        scroll={false}>
        <View style={{padding: 16}}>
          <Segmented
            value={appSettings.theme}
            onChange={v => {
              setSetting('theme', v);
              setThemeOpen(false);
            }}
            options={[
              {value: 'system', label: 'System'},
              {value: 'light', label: 'Light'},
              {value: 'dark', label: 'Dark'},
            ]}
          />
        </View>
      </BottomSheet>
      <ReminderSheet
        visible={reminderOpen}
        time={appSettings.reminderTime}
        onClose={() => setReminderOpen(false)}
        onSave={async tm => {
          setReminderOpen(false);
          await setReminder(tm);
        }}
      />
    </Screen>
  );
}
