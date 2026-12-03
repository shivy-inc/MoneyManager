import React, {useCallback, useMemo, useRef, useState} from 'react';
import {Linking, Pressable, StyleSheet, View} from 'react-native';
import {
  Camera,
  type CameraRef,
  isScannedCode,
  useCameraDevice,
  useCameraPermission,
  useObjectOutput,
} from 'react-native-vision-camera';
import {Button} from '~/components/Button';
import {Icon} from '~/components/Icon';
import {Text} from '~/components/Text';
import {useTheme} from '~/layout/ThemeProvider';
import {useNavigation} from '@react-navigation/native';
import type {NativeStackNavigationProp} from '@react-navigation/native-stack';
import type {RootParams} from '~/types/navigation-stacks/root';
import {parseUpi} from '~/utils/upi';
import {pickQrFromPhotos} from '~/utils/device';
import {useTorch} from './useTorch';

export function ScanQrScreen(): React.JSX.Element {
  const t = useTheme();
  const nav = useNavigation<NativeStackNavigationProp<RootParams>>();
  const {hasPermission, canRequestPermission, requestPermission} =
    useCameraPermission();
  const device = useCameraDevice('back');
  const [message, setMessage] = useState<string | null>(null);
  const done = useRef(false);
  const cameraRef = useRef<CameraRef>(null);
  const {mode: flash, cycle: cycleFlash} = useTorch(cameraRef);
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
          nav.replace('TxEdit', {upi});
          return;
        }
        setMessage('That QR code is not a UPI payment code.');
      }
    },
    [nav],
  );
  const fromPhotos = async () => {
    try {
      const codes = await pickQrFromPhotos();
      if (codes === null || done.current) {
        return; // cancelled
      }
      const upi = codes.map(parseUpi).find(Boolean);
      if (upi) {
        done.current = true;
        nav.replace('TxEdit', {upi});
      } else {
        setMessage(
          codes.length
            ? 'That QR code is not a UPI payment code.'
            : 'No QR code found in that image.',
        );
      }
    } catch {
      setMessage('Could not open your photos.');
    }
  };

  const photosButton = (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Choose a QR code from Photos"
      onPress={fromPhotos}
      style={styles.photos}>
      <Icon name="image" size={22} color="#FFFFFF" strokeWidth={2} />
      <Text variant="bodyStrong" color="#FFFFFF">
        Choose from Photos
      </Text>
    </Pressable>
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

  const flashLabel = {off: 'Off', on: 'On', auto: 'Auto'}[flash];
  const flashButton = device?.hasTorch ? (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Flash: ${flashLabel}. Tap to change`}
      onPress={cycleFlash}
      style={styles.flash}>
      <Icon
        name="bolt"
        size={20}
        color={flash === 'off' ? '#FFFFFF' : '#FFD60A'}
        strokeWidth={2.2}
      />
      <Text variant="caption" color="#FFFFFF">
        {flashLabel}
      </Text>
    </Pressable>
  ) : null;

  if (!hasPermission) {
    return (
      <View style={[styles.center, {backgroundColor: t.colors.bg}]}>
        <Text variant="headline">Scan a UPI QR code</Text>
        <Text variant="callout" color="ink2" style={styles.centerText}>
          Allow the camera to scan a code, or pick a screenshot of one from
          Photos. The camera is only used to read QR codes; nothing is recorded
          or sent.
        </Text>
        {message ? (
          <Text variant="callout" color="redText" style={styles.centerText}>
            {message}
          </Text>
        ) : null}
        <Button label="Choose from Photos" onPress={fromPhotos} />
        {canRequestPermission ? (
          <Button
            label="Allow camera"
            kind="secondary"
            onPress={requestPermission}
          />
        ) : (
          <Button
            label="Open Settings"
            kind="secondary"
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
        <Button label="Choose from Photos" onPress={fromPhotos} />
        <Button label="Close" kind="ghost" onPress={() => nav.goBack()} />
      </View>
    );
  }
  return (
    <View style={styles.fill}>
      <Camera
        style={StyleSheet.absoluteFill}
        device={device}
        ref={cameraRef}
        isActive
        outputs={[objectOutput]}
      />
      {close}
      {flashButton}
      <View style={styles.hint} pointerEvents="none">
        <Text variant="bodyStrong" color="#FFFFFF" style={styles.hintText}>
          {message ?? 'Point at a UPI QR code'}
        </Text>
      </View>
      <View style={styles.photosWrap}>{photosButton}</View>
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
  flash: {
    position: 'absolute',
    top: 56,
    left: 16,
    minWidth: 44,
    height: 44,
    paddingHorizontal: 12,
    borderRadius: 22,
    flexDirection: 'row',
    gap: 6,
    backgroundColor: 'rgba(0,0,0,0.5)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  photosWrap: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 48,
    alignItems: 'center',
  },
  photos: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    minHeight: 48,
    paddingHorizontal: 18,
    borderRadius: 24,
    backgroundColor: 'rgba(0,0,0,0.6)',
  },
  hint: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 120,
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
