import React, {
  createContext,
  useCallback,
  useContext,
  useRef,
  useState,
} from 'react';
import {Pressable, View} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {Text} from './Text';
import {useTheme} from '~/layout/ThemeProvider';

interface ToastOptions {
  message: string;
  action?: string;
  onAction?: () => void;
  durationMs?: number;
}
const ToastContext = createContext<(o: ToastOptions) => void>(() => {});
export const useToast = () => useContext(ToastContext);

export function ToastProvider({
  children,
}: {
  children: React.ReactNode;
}): React.JSX.Element {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const [toast, setToast] = useState<ToastOptions | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const show = useCallback((o: ToastOptions) => {
    if (timer.current) {
      clearTimeout(timer.current);
    }
    setToast(o);
    timer.current = setTimeout(() => setToast(null), o.durationMs ?? 5000);
  }, []);
  return (
    <ToastContext.Provider value={show}>
      {children}
      {toast ? (
        <View
          pointerEvents="box-none"
          style={{
            position: 'absolute',
            left: 16,
            right: 16,
            bottom: insets.bottom + 64,
          }}>
          <View
            accessibilityRole="alert"
            style={{
              minHeight: 48,
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              paddingLeft: 16,
              borderRadius: t.radii.md,
              backgroundColor: t.colors.toastBg,
            }}>
            <Text variant="callout" color={t.colors.toastFg} style={{flex: 1}}>
              {toast.message}
            </Text>
            {toast.action ? (
              <Pressable
                accessibilityRole="button"
                onPress={() => {
                  toast.onAction?.();
                  setToast(null);
                }}
                style={{
                  minWidth: 64,
                  minHeight: 44,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}>
                <Text variant="bodyStrong" color={t.colors.toastAction}>
                  {toast.action}
                </Text>
              </Pressable>
            ) : null}
          </View>
        </View>
      ) : null}
    </ToastContext.Provider>
  );
}
