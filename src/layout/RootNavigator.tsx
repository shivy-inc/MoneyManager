import React, {useMemo} from 'react';
import {
  DarkTheme,
  DefaultTheme,
  NavigationContainer,
  Theme as NavTheme,
} from '@react-navigation/native';
import {createBottomTabNavigator} from '@react-navigation/bottom-tabs';
import {createNativeStackNavigator} from '@react-navigation/native-stack';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {Icon} from '~/components/Icon';
import {ScanTabButton} from '~/components/ScanTabButton';
import {useTheme} from '~/layout/ThemeProvider';
import * as S from '~/screens';
import type {
  AccountsStackParams,
  DailyStackParams,
  MoreStackParams,
  RootParams,
  StatsStackParams,
  TabParams,
} from '~/types/navigation-stacks/root';

const tabIcon =
  (name: string) =>
  ({color, size}: {color: string; size: number}) =>
    <Icon name={name} color={color} size={size} />;

const Root = createNativeStackNavigator<RootParams>();
const Tabs = createBottomTabNavigator<TabParams>();
const DailyStack = createNativeStackNavigator<DailyStackParams>();
const StatsStack = createNativeStackNavigator<StatsStackParams>();
const AccountsStack = createNativeStackNavigator<AccountsStackParams>();
const MoreStack = createNativeStackNavigator<MoreStackParams>();

/** Header look for pushed screens (tab roots draw their own header). */
function useHeader() {
  const t = useTheme();
  return {
    headerStyle: {backgroundColor: t.colors.surface},
    headerTintColor: t.colors.tealText,
    headerTitleStyle: {fontWeight: t.fonts.semibold, color: t.colors.ink},
    headerBackButtonDisplayMode: 'minimal' as const,
    contentStyle: {backgroundColor: t.colors.bg},
  };
}

function DailyNav(): React.JSX.Element {
  const h = useHeader();
  return (
    <DailyStack.Navigator screenOptions={h}>
      <DailyStack.Screen
        name="Daily"
        component={S.DailyScreen}
        options={{headerShown: false}}
      />
      <DailyStack.Screen
        name="AllTransactions"
        component={S.AllTransactionsScreen}
        options={{title: 'All transactions'}}
      />
    </DailyStack.Navigator>
  );
}

function StatsNav(): React.JSX.Element {
  const h = useHeader();
  return (
    <StatsStack.Navigator screenOptions={h}>
      <StatsStack.Screen
        name="Stats"
        component={S.StatsScreen}
        options={{headerShown: false}}
      />
      <StatsStack.Screen
        name="StatsCategory"
        component={S.StatsCategoryScreen}
        options={{title: 'Category'}}
      />
      <StatsStack.Screen
        name="StatsSub"
        component={S.StatsSubScreen}
        options={{title: 'Subcategory'}}
      />
    </StatsStack.Navigator>
  );
}

function AccountsNav(): React.JSX.Element {
  const h = useHeader();
  return (
    <AccountsStack.Navigator screenOptions={h}>
      <AccountsStack.Screen
        name="Accounts"
        component={S.AccountsScreen}
        options={{headerShown: false}}
      />
    </AccountsStack.Navigator>
  );
}

function MoreNav(): React.JSX.Element {
  const h = useHeader();
  return (
    <MoreStack.Navigator screenOptions={h}>
      <MoreStack.Screen
        name="More"
        component={S.MoreScreen}
        options={{headerShown: false}}
      />
      <MoreStack.Screen
        name="TransactionSettings"
        component={S.TransactionSettingsScreen}
        options={{title: 'Transaction settings'}}
      />
      <MoreStack.Screen
        name="PaymentApps"
        component={S.PaymentAppsScreen}
        options={{title: 'Payment apps'}}
      />
      <MoreStack.Screen
        name="Currencies"
        component={S.CurrenciesScreen}
        options={{title: 'Currencies'}}
      />
      <MoreStack.Screen
        name="Backup"
        component={S.BackupScreen}
        options={{title: 'Backup & restore'}}
      />
      <MoreStack.Screen name="Repeats" component={S.RepeatsScreen} />
      <MoreStack.Screen name="RepeatEdit" component={S.RepeatEditScreen} />
      <MoreStack.Screen name="Categories" component={S.CategoriesScreen} />
      <MoreStack.Screen name="CategorySubs" component={S.CategorySubsScreen} />
      <MoreStack.Screen
        name="CategoryEdit"
        component={S.CategoryEditScreen}
        options={{title: 'Category'}}
      />
      <MoreStack.Screen
        name="ImportExport"
        component={S.ImportExportScreen}
        options={{title: 'Import & export'}}
      />
    </MoreStack.Navigator>
  );
}

/** Placeholder for the Scan tab; its button opens the scanner instead. */
const EmptyScreen = (): null => null;
const scanTabButton = () => <ScanTabButton />;

function TabNav(): React.JSX.Element {
  const t = useTheme();
  // Compact bar: icon and label sizes are unchanged; only the padding around them shrinks.
  // The home-indicator inset is kept (minus 10pt) so the bar never sits under it.
  const bottom = Math.max(useSafeAreaInsets().bottom - 10, 0);
  return (
    <Tabs.Navigator
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: t.colors.tealText,
        tabBarInactiveTintColor: t.colors.ink2,
        tabBarLabelStyle: {fontWeight: t.fonts.medium},
        tabBarStyle: {
          backgroundColor: t.colors.surface,
          borderTopColor: t.colors.line,
          height: 48 + bottom,
          paddingTop: 4,
          paddingBottom: bottom,
        },
        tabBarItemStyle: {paddingVertical: 0},
      }}>
      <Tabs.Screen
        name="DailyTab"
        component={DailyNav}
        options={{title: 'Daily', tabBarIcon: tabIcon('list')}}
      />
      <Tabs.Screen
        name="StatsTab"
        component={StatsNav}
        options={{title: 'Stats', tabBarIcon: tabIcon('pie')}}
      />
      <Tabs.Screen
        name="ScanTab"
        component={EmptyScreen}
        options={{title: 'Scan', tabBarButton: scanTabButton}}
      />
      <Tabs.Screen
        name="AccountsTab"
        component={AccountsNav}
        options={{title: 'Accounts', tabBarIcon: tabIcon('wallet')}}
      />
      <Tabs.Screen
        name="MoreTab"
        component={MoreNav}
        options={{title: 'More', tabBarIcon: tabIcon('grid')}}
      />
    </Tabs.Navigator>
  );
}

export function RootNavigator(): React.JSX.Element {
  const t = useTheme();
  const navTheme = useMemo<NavTheme>(() => {
    const base = t.scheme === 'dark' ? DarkTheme : DefaultTheme;
    return {
      ...base,
      colors: {
        ...base.colors,
        primary: t.colors.teal,
        background: t.colors.bg,
        card: t.colors.surface,
        text: t.colors.ink,
        border: t.colors.line,
        notification: t.colors.red,
      },
    };
  }, [t]);
  return (
    <NavigationContainer theme={navTheme}>
      <Root.Navigator screenOptions={{headerShown: false}}>
        <Root.Screen name="Tabs" component={TabNav} />
        <Root.Screen
          name="TxEdit"
          component={S.TxEditScreen}
          options={{presentation: 'modal'}}
        />
        <Root.Screen
          name="ScanQr"
          component={S.ScanQrScreen}
          options={{presentation: 'fullScreenModal'}}
        />
      </Root.Navigator>
    </NavigationContainer>
  );
}
