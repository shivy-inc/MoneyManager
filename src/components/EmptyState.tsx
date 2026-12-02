import React from 'react';
import {View} from 'react-native';
import {Text} from './Text';
import {Icon} from './Icon';
import {Button} from './Button';
import {useTheme} from '~/layout/ThemeProvider';

export function EmptyState({
  icon = 'list',
  title,
  body,
  action,
  onAction,
}: {
  icon?: string;
  title: string;
  body?: string;
  action?: string;
  onAction?: () => void;
}): React.JSX.Element {
  const t = useTheme();
  return (
    <View style={{alignItems: 'center', padding: 32, gap: 8}}>
      <View
        style={{
          width: 64,
          height: 64,
          borderRadius: 32,
          backgroundColor: t.colors.tealSoft,
          alignItems: 'center',
          justifyContent: 'center',
        }}>
        <Icon name={icon} size={28} color={t.colors.tealText} />
      </View>
      <Text variant="headline">{title}</Text>
      {body ? (
        <Text variant="callout" color="ink2" style={{textAlign: 'center'}}>
          {body}
        </Text>
      ) : null}
      {action && onAction ? (
        <Button label={action} onPress={onAction} style={{marginTop: 8}} />
      ) : null}
    </View>
  );
}
