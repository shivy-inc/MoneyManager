import React from 'react';
import {Pressable, View} from 'react-native';
import {Text} from './Text';

export function SectionHeader({
  title,
  action,
  onAction,
}: {
  title: string;
  action?: string;
  onAction?: () => void;
}): React.JSX.Element {
  return (
    <View
      style={{
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        minHeight: 32,
        paddingHorizontal: 4,
      }}>
      <Text
        variant="micro"
        color="ink2"
        style={{textTransform: 'uppercase', letterSpacing: 0.6}}>
        {title}
      </Text>
      {action ? (
        <Pressable accessibilityRole="button" onPress={onAction} hitSlop={10}>
          <Text variant="caption" color="tealText">
            {action}
          </Text>
        </Pressable>
      ) : null}
    </View>
  );
}
