import {NativeModules, Platform} from 'react-native';

/**
 * Thin wrapper over the optional native module `MMDevice` (ios/MoneyManager/MMDevice.m):
 * biometric/device-passcode auth and a daily local notification. Falls back gracefully
 * (returns false) where the module is unavailable, e.g. in Jest or on Android.
 */
interface MMDeviceModule {
  authenticate(reason: string): Promise<boolean>;
  canAuthenticate(): Promise<boolean>;
  scheduleDailyReminder(
    hour: number,
    minute: number,
    title: string,
    body: string,
  ): Promise<boolean>;
  cancelDailyReminder(): Promise<void>;
  pickQrFromPhotos(): Promise<string[] | null>;
  pickImageFromPhotos(side: number): Promise<string | null>;
}
const mod: MMDeviceModule | undefined =
  Platform.OS === 'ios'
    ? (NativeModules.MMDevice as MMDeviceModule | undefined)
    : undefined;

export const deviceAvailable = !!mod;
export const canAuthenticate = async (): Promise<boolean> =>
  mod ? mod.canAuthenticate() : false;
export const authenticate = async (reason: string): Promise<boolean> =>
  mod ? mod.authenticate(reason) : false;
export const scheduleDailyReminder = async (time: string): Promise<boolean> => {
  if (!mod) {
    return false;
  }
  const [h, m] = time.split(':').map(Number);
  return mod.scheduleDailyReminder(
    h,
    m,
    'Money Manager',
    "Don't forget to log today's spending.",
  );
};
export const cancelDailyReminder = async (): Promise<void> => {
  await mod?.cancelDailyReminder();
};

/** Opens the photo picker and returns QR texts in the chosen image (null = cancelled). */
export const pickQrFromPhotos = async (): Promise<string[] | null> =>
  mod ? mod.pickQrFromPhotos() : null;

/** Opens the photo picker; returns a square JPEG data URI of up to `side` px (null = cancelled). */
export const pickImageFromPhotos = async (side = 512): Promise<string | null> =>
  mod ? mod.pickImageFromPhotos(side) : null;
