import React from 'react';
import {Pressable, View} from 'react-native';
import {Text} from './Text';
import {Icon} from './Icon';
import {IconTile} from './IconTile';
import {useTheme} from '~/layout/ThemeProvider';

export function ListRow({
  icon,
  color,
  title,
  subtitle,
  value,
  right,
  onPress,
  chevron = true,
  destructive,
}: {
  icon?: string;
  color?: string;
  title: string;
  subtitle?: string;
  value?: string;
  right?: React.ReactNode;
  onPress?: () => void;
  chevron?: boolean;
  destructive?: boolean;
}): React.JSX.Element {
  const t = useTheme();
  const tone = color ?? t.colors.tealText;
  return (
    <Pressable
      accessibilityRole={onPress ? 'button' : undefined}
      onPress={onPress}
      disabled={!onPress}
      style={{
        minHeight: 56,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        paddingHorizontal: 14,
        paddingVertical: 8,
      }}>
      {icon ? (
        <IconTile
          icon={icon}
          color={destructive ? t.colors.redText : tone}
          size={34}
        />
      ) : null}
      <View style={{flex: 1}}>
        <Text variant="body" color={destructive ? 'redText' : 'ink'}>
          {title}
        </Text>
        {subtitle ? (
          <Text variant="footnote" color="ink2">
            {subtitle}
          </Text>
        ) : null}
      </View>
      {value ? (
        <Text variant="callout" color="ink2">
          {value}
        </Text>
      ) : null}
      {right}
      {onPress && chevron ? (
        <Icon name="chevR" size={18} color={t.colors.ink3} />
      ) : null}
    </Pressable>
  );
}

export function Divider(): React.JSX.Element {
  const t = useTheme();
  return (
    <View
      style={{height: 1, backgroundColor: t.colors.line2, marginLeft: 14}}
    />
  );
}
