import React, {useCallback, useEffect, useRef, useState} from 'react';
import {AppState, View} from 'react-native';
import {Button} from '~/components/Button';
import {Icon} from '~/components/Icon';
import {Text} from '~/components/Text';
import {useTheme} from '~/layout/ThemeProvider';
import {useData} from '~/stores/data';
import {authenticate, canAuthenticate} from '~/utils/device';

/** Covers the app with a lock screen when the passcode setting is on. */
export function LockGate({
  children,
}: {
  children: React.ReactNode;
}): React.JSX.Element {
  const t = useTheme();
  const enabled = useData(s => s.appSettings.passcodeEnabled);
  const [locked, setLocked] = useState(enabled);
  const busy = useRef(false);

  const unlock = useCallback(async () => {
    if (busy.current) {
      return;
    }
    busy.current = true;
    try {
      // If the device can no longer authenticate we must not lock the user out of their data.
      if (
        !(await canAuthenticate()) ||
        (await authenticate('Unlock Money Manager'))
      ) {
        setLocked(false);
      }
    } finally {
      busy.current = false;
    }
  }, []);

  useEffect(() => {
    if (enabled && locked) {
      unlock();
    }
    if (!enabled) {
      setLocked(false);
    }
  }, [enabled, locked, unlock]);

  useEffect(() => {
    const sub = AppState.addEventListener('change', s => {
      if (s === 'background' && enabled) {
        setLocked(true);
      }
    });
    return () => sub.remove();
  }, [enabled]);

  return (
    <View style={{flex: 1}}>
      {children}
      {enabled && locked ? (
        <View
          accessibilityViewIsModal
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: t.colors.bg,
            alignItems: 'center',
            justifyContent: 'center',
            gap: 16,
          }}>
          <Icon name="lock" size={40} color={t.colors.tealText} />
          <Text variant="title">Money Manager is locked</Text>
          <Button label="Unlock" onPress={unlock} style={{minWidth: 160}} />
        </View>
      ) : null}
    </View>
  );
}
