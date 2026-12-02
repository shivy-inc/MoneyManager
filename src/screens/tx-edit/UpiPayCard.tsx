import React from 'react';
import {Pressable, View} from 'react-native';
import {Text} from '~/components/Text';
import {useTheme} from '~/layout/ThemeProvider';
import {UPI_APP_NAMES, UpiApp, UpiPayee} from '~/utils/upi';

/** Scanned payee (name + UPI ID) with the payment-app chips. */
export function UpiPayCard({
  upi,
  apps,
  app,
  onApp,
}: {
  upi: UpiPayee;
  apps: UpiApp[];
  app: UpiApp;
  onApp: (a: UpiApp) => void;
}): React.JSX.Element {
  const t = useTheme();
  return (
    <View
      style={{
        padding: 12,
        gap: 10,
        borderRadius: t.radii.md,
        backgroundColor: t.colors.surface,
        borderWidth: 1,
        borderColor: t.colors.line,
      }}>
      <View>
        <Text variant="bodyStrong" numberOfLines={1}>
          {upi.pn ?? upi.pa}
        </Text>
        <Text variant="footnote" color="ink2" numberOfLines={1}>
          {upi.pa}
        </Text>
      </View>
      <View style={{flexDirection: 'row', flexWrap: 'wrap', gap: 8}}>
        {apps.map(a => {
          const on = a === app;
          return (
            <Pressable
              key={a}
              accessibilityRole="button"
              accessibilityState={{selected: on}}
              onPress={() => onApp(a)}
              style={{
                minHeight: 34,
                justifyContent: 'center',
                paddingHorizontal: 12,
                borderRadius: 17,
                borderWidth: 1,
                borderColor: on ? t.colors.teal : t.colors.line,
                backgroundColor: on ? t.colors.tealSoft : t.colors.surface2,
              }}>
              <Text variant="callout" color={on ? 'tealText' : 'ink2'}>
                {UPI_APP_NAMES[a]}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}
