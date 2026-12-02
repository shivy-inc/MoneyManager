import React, {useEffect, useState} from 'react';
import {Linking, ScrollView, Switch, View} from 'react-native';
import {Card} from '~/components/Card';
import {Icon} from '~/components/Icon';
import {Divider, ListRow} from '~/components/ListRow';
import {SectionHeader} from '~/components/SectionHeader';
import {Text} from '~/components/Text';
import {useTheme} from '~/layout/ThemeProvider';
import {useDataPick} from '~/stores/data';
import {UPI_APPS, UPI_APP_NAMES, UPI_PAY_PREFIX, UpiApp} from '~/utils/upi';

/** Which UPI apps are installed (needs the scheme in LSApplicationQueriesSchemes). */
function useInstalled(): Partial<Record<UpiApp, boolean>> {
  const [installed, setInstalled] = useState<Partial<Record<UpiApp, boolean>>>(
    {},
  );
  useEffect(() => {
    Promise.all(
      UPI_APPS.map(async a => {
        const ok = await Linking.canOpenURL(UPI_PAY_PREFIX[a]).catch(
          () => false,
        );
        return [a, ok] as const;
      }),
    ).then(pairs => setInstalled(Object.fromEntries(pairs)));
  }, []);
  return installed;
}

export function PaymentAppsScreen(): React.JSX.Element {
  const t = useTheme();
  const {appSettings, setSetting} = useDataPick('appSettings', 'setSetting');
  const {paymentApps, defaultPaymentApp} = appSettings;
  const installed = useInstalled();

  const status = (a: UpiApp) =>
    installed[a] === undefined
      ? undefined
      : installed[a]
      ? 'Installed'
      : 'Not installed';

  const toggle = async (a: UpiApp, on: boolean) => {
    const next = UPI_APPS.filter(x => (x === a ? on : paymentApps.includes(x)));
    if (next.length === 0) {
      return;
    }
    await setSetting('paymentApps', next.join(','));
    if (!next.includes(defaultPaymentApp)) {
      await setSetting('defaultPaymentApp', next[0]);
    }
  };

  return (
    <ScrollView
      alwaysBounceVertical={false}
      style={{backgroundColor: t.colors.bg}}
      contentContainerStyle={{padding: 16, gap: 16, paddingBottom: 40}}>
      <View style={{gap: 6}}>
        <SectionHeader title="Default app" />
        <Card style={{overflow: 'hidden'}}>
          {paymentApps.map((a, i) => (
            <React.Fragment key={a}>
              {i > 0 ? <Divider /> : null}
              <ListRow
                title={UPI_APP_NAMES[a]}
                subtitle={status(a)}
                chevron={false}
                onPress={() => setSetting('defaultPaymentApp', a)}
                right={
                  a === defaultPaymentApp ? (
                    <Icon name="check" size={22} color={t.colors.tealText} />
                  ) : undefined
                }
              />
            </React.Fragment>
          ))}
        </Card>
        <Text variant="footnote" color="ink2" style={{paddingHorizontal: 4}}>
          Used first when you pay.
        </Text>
      </View>

      <View style={{gap: 6}}>
        <SectionHeader title="Preferred apps" />
        <Card style={{overflow: 'hidden'}}>
          {UPI_APPS.map((a, i) => {
            const on = paymentApps.includes(a);
            return (
              <React.Fragment key={a}>
                {i > 0 ? <Divider /> : null}
                <ListRow
                  title={UPI_APP_NAMES[a]}
                  subtitle={status(a)}
                  chevron={false}
                  right={
                    <Switch
                      accessibilityLabel={UPI_APP_NAMES[a]}
                      value={on}
                      disabled={on && paymentApps.length === 1}
                      onValueChange={v => toggle(a, v)}
                      trackColor={{
                        true: t.colors.primary,
                        false: t.colors.line,
                      }}
                    />
                  }
                />
              </React.Fragment>
            );
          })}
        </Card>
        <Text variant="footnote" color="ink2" style={{paddingHorizontal: 4}}>
          Only these apps are offered when paying. Keep at least one on.
        </Text>
      </View>
    </ScrollView>
  );
}
