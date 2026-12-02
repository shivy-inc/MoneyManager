import React from 'react';
import {Pressable, TextInput, View} from 'react-native';
import {Icon} from '~/components/Icon';
import {Text} from '~/components/Text';
import {useTheme} from '~/layout/ThemeProvider';
import {useFilteredMonth} from '~/stores/hooks';
import {useUiPick} from '~/stores/ui';

export function DailyHeader(): React.JSX.Element {
  const t = useTheme();
  const filtered = useFilteredMonth();
  const {search, searchOpen, setSearch, setSearchOpen} = useUiPick(
    'search',
    'searchOpen',
    'setSearch',
    'setSearchOpen',
  );
  return (
    <View style={{gap: 12, paddingBottom: 4, paddingHorizontal: 16}}>
      {searchOpen ? (
        <View
          style={{
            height: 44,
            flexDirection: 'row',
            alignItems: 'center',
            gap: 8,
            paddingLeft: 12,
            backgroundColor: t.colors.surface,
            borderWidth: 1,
            borderColor: t.colors.teal,
            borderRadius: t.radii.md,
          }}>
          <Icon
            name="search"
            size={17}
            color={t.colors.ink2}
            strokeWidth={2.25}
          />
          <TextInput
            autoFocus
            accessibilityLabel="Search transactions"
            placeholder="Search transactions"
            placeholderTextColor={t.colors.ink3}
            value={search}
            onChangeText={setSearch}
            style={[t.typography.subhead, {flex: 1, color: t.colors.ink}]}
          />
          <Text variant="caption" color="ink2">
            {filtered.length} result{filtered.length === 1 ? '' : 's'}
          </Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Clear search"
            onPress={() => setSearchOpen(false)}
            style={{
              width: 40,
              height: 40,
              alignItems: 'center',
              justifyContent: 'center',
            }}>
            <Icon
              name="close"
              size={16}
              color={t.colors.ink2}
              strokeWidth={2.25}
            />
          </Pressable>
        </View>
      ) : null}
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          paddingLeft: 4,
          marginTop: -4,
        }}>
        <Text
          variant="micro"
          color="ink2"
          style={{textTransform: 'uppercase', letterSpacing: 0.6}}>
          Transactions
        </Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Search"
          accessibilityState={{selected: searchOpen}}
          onPress={() => setSearchOpen(!searchOpen)}
          style={{
            width: 44,
            height: 44,
            alignItems: 'center',
            justifyContent: 'center',
          }}>
          <Icon
            name="search"
            size={20}
            color={searchOpen ? t.colors.tealText : t.colors.ink}
            strokeWidth={2.25}
          />
        </Pressable>
      </View>
    </View>
  );
}
