import React from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  View,
} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {Text} from './Text';
import {Icon} from './Icon';
import {useTheme} from '~/layout/ThemeProvider';

export function BottomSheet({
  visible,
  title,
  onClose,
  children,
  maxHeight = 0.8,
  scroll = true,
}: {
  visible: boolean;
  title?: string;
  onClose: () => void;
  children: React.ReactNode;
  maxHeight?: number;
  scroll?: boolean;
}): React.JSX.Element {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}>
      {/* Lifts the sheet above the keyboard so focused fields stay visible. */}
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={{flex: 1}}>
        <Pressable
          accessibilityLabel="Close"
          onPress={onClose}
          style={{flex: 1, backgroundColor: t.colors.scrim}}
        />
        <View
          style={{
            backgroundColor: t.colors.surface,
            borderTopLeftRadius: t.radii.sheet,
            borderTopRightRadius: t.radii.sheet,
            paddingBottom: insets.bottom + 8,
            maxHeight: `${maxHeight * 100}%`,
          }}>
          <View style={{alignItems: 'center', paddingTop: 8}}>
            <View
              style={{
                width: 36,
                height: 4,
                borderRadius: 2,
                backgroundColor: t.colors.line,
              }}
            />
          </View>
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              paddingHorizontal: 16,
              minHeight: 48,
            }}>
            <Text variant="headline" accessibilityRole="header">
              {title}
            </Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Close"
              onPress={onClose}
              style={{
                width: 44,
                height: 44,
                alignItems: 'center',
                justifyContent: 'center',
              }}>
              <Icon
                name="close"
                size={20}
                color={t.colors.ink2}
                strokeWidth={2.25}
              />
            </Pressable>
          </View>
          {scroll ? (
            <ScrollView
              alwaysBounceVertical={false}
              automaticallyAdjustKeyboardInsets
              keyboardShouldPersistTaps="handled">
              {children}
            </ScrollView>
          ) : (
            children
          )}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}
