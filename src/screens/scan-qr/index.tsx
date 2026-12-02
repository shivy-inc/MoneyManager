import React, {useCallback, useMemo, useRef, useState} from 'react';
import {Linking, Pressable, StyleSheet, View} from 'react-native';
import {
  Camera,
  isScannedCode,
  useCameraDevice,
  useCameraPermission,
  useObjectOutput,
} from 'react-native-vision-camera';
import {Button} from '~/components/Button';
import {Icon} from '~/components/Icon';
import {Text} from '~/components/Text';
import {useTheme} from '~/layout/ThemeProvider';
import {useNav} from '~/layout/useNav';
import {useScan} from '~/stores/scan';
import {parseUpi} from '~/utils/upi';

export function ScanQrScreen(): React.JSX.Element {
  const t = useTheme();
  const nav = useNav();
  const setResult = useScan(s => s.setResult);
  const {hasPermission, canRequestPermission, requestPermission} =
    useCameraPermission();
  const device = useCameraDevice('back');
  const [message, setMessage] = useState<string | null>(null);
  const done = useRef(false);
  const types = useMemo(() => ['qr' as const], []);

  const onScanned = useCallback(
    (objects: unknown[]) => {
      if (done.current) {
        return;
      }
      for (const o of objects) {
        const v = isScannedCode(o as never)
          ? (o as {value?: string}).value
          : undefined;
        if (!v) {
          continue;
        }
        const upi = parseUpi(v);
        if (upi) {
          done.current = true;
          setResult(upi);
          nav.goBack();
          return;
        }
        setMessage('That QR code is not a UPI payment code.');
      }
    },
    [nav, setResult],
  );
  const objectOutput = useObjectOutput({
    types,
    onObjectsScanned: onScanned as never,
  });

  const close = (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Close scanner"
      onPress={() => nav.goBack()}
      style={styles.close}>
      <Icon name="close" size={22} color="#FFFFFF" strokeWidth={2.4} />
    </Pressable>
  );

  if (!hasPermission) {
    return (
      <View style={[styles.center, {backgroundColor: t.colors.bg}]}>
        <Text variant="headline">Camera access needed</Text>
        <Text variant="callout" color="ink2" style={styles.centerText}>
          Money Manager uses the camera only to read UPI QR codes. Nothing is
          recorded or sent.
        </Text>
        {canRequestPermission ? (
          <Button label="Allow camera" onPress={requestPermission} />
        ) : (
          <Button
            label="Open Settings"
            onPress={() => Linking.openSettings()}
          />
        )}
        <Button label="Cancel" kind="ghost" onPress={() => nav.goBack()} />
      </View>
    );
  }
  if (!device) {
    return (
      <View style={[styles.center, {backgroundColor: t.colors.bg}]}>
        <Text variant="headline">No camera available</Text>
        <Button label="Close" onPress={() => nav.goBack()} />
      </View>
    );
  }
  return (
    <View style={styles.fill}>
      <Camera
        style={StyleSheet.absoluteFill}
        device={device}
        isActive
        outputs={[objectOutput]}
      />
      {close}
      <View style={styles.hint} pointerEvents="none">
        <Text variant="bodyStrong" color="#FFFFFF" style={styles.hintText}>
          {message ?? 'Point at a UPI QR code'}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: {flex: 1, backgroundColor: '#000'},
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    gap: 12,
  },
  centerText: {textAlign: 'center'},
  close: {
    position: 'absolute',
    top: 56,
    right: 16,
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(0,0,0,0.5)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  hint: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 80,
    alignItems: 'center',
  },
  hintText: {
    backgroundColor: 'rgba(0,0,0,0.55)',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 16,
    overflow: 'hidden',
  },
});
