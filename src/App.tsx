import React, {useEffect} from 'react';
import {ActivityIndicator, AppState, StatusBar, View} from 'react-native';
import {SafeAreaProvider} from 'react-native-safe-area-context';
import {Text} from '~/components/Text';
import {ToastProvider} from '~/components/Toast';
import {LockGate} from '~/layout/LockGate';
import {RootNavigator} from '~/layout/RootNavigator';
import {ThemeProvider, useThemeContext} from '~/layout/ThemeProvider';
import {useData, useDataPick} from '~/stores/data';

function Boot(): React.JSX.Element {
  const {theme, setPreference} = useThemeContext();
  const {ready, error, init, runRecurrences} = useDataPick(
    'ready',
    'error',
    'init',
    'runRecurrences',
  );
  const pref = useData(s => s.appSettings.theme);

  useEffect(() => {
    init();
  }, [init]);
  useEffect(() => {
    setPreference(pref);
  }, [pref, setPreference]);
  // create due repeats whenever the app returns to the foreground
  useEffect(() => {
    const sub = AppState.addEventListener('change', s => {
      if (s === 'active') {
        runRecurrences();
      }
    });
    return () => sub.remove();
  }, [runRecurrences]);

  return (
    <>
      <StatusBar
        barStyle={theme.scheme === 'dark' ? 'light-content' : 'dark-content'}
      />
      {error ? (
        <View
          style={{
            flex: 1,
            alignItems: 'center',
            justifyContent: 'center',
            padding: 24,
            backgroundColor: theme.colors.bg,
          }}>
          <Text variant="headline">Could not open the database</Text>
          <Text
            variant="callout"
            color="ink2"
            style={{textAlign: 'center', marginTop: 8}}>
            {error}
          </Text>
        </View>
      ) : !ready ? (
        <View
          style={{
            flex: 1,
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: theme.colors.bg,
          }}>
          <ActivityIndicator color={theme.colors.teal} />
        </View>
      ) : (
        <ToastProvider>
          <LockGate>
            <RootNavigator />
          </LockGate>
        </ToastProvider>
      )}
    </>
  );
}

export default function App(): React.JSX.Element {
  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <Boot />
      </ThemeProvider>
    </SafeAreaProvider>
  );
}
