import React from 'react';
import {ScrollView, View} from 'react-native';
import {useRoute} from '@react-navigation/native';
import {Card} from '~/components/Card';
import {Icon} from '~/components/Icon';
import {HeaderAddButton} from '~/components/HeaderAddButton';
import {Divider, ListRow} from '~/components/ListRow';
import {Text} from '~/components/Text';
import {useTheme} from '~/layout/ThemeProvider';
import {useNav} from '~/layout/useNav';
import {formatMoney} from '~/domain';
import {useData} from '~/stores/data';

/** Subcategories of one parent; the first row edits the parent itself. */
export function CategorySubsScreen(): React.JSX.Element {
  const t = useTheme();
  const nav = useNav();
  const {categoryId} = useRoute().params as {categoryId: number};
  const categories = useData(s => s.categories);
  const parent = categories.find(c => c.id === categoryId);
  const subs = categories.filter(c => c.parentId === categoryId);

  const AddButton = React.useCallback(
    () => (
      <HeaderAddButton
        label="New subcategory"
        screen="CategoryEdit"
        params={{parentId: categoryId}}
      />
    ),
    [categoryId],
  );
  React.useLayoutEffect(() => {
    nav.setOptions({title: parent?.name ?? 'Category', headerRight: AddButton});
  }, [nav, parent?.name, AddButton]);

  const cap = (n: number | null) =>
    n ? `${formatMoney(n, {trimZeros: true})} cap` : undefined;

  return (
    <ScrollView
      alwaysBounceVertical={false}
      style={{backgroundColor: t.colors.bg}}
      contentContainerStyle={{padding: 16, gap: 12, paddingBottom: 32}}>
      {parent ? (
        <Card style={{overflow: 'hidden'}}>
          <ListRow
            icon={parent.icon ?? 'spark'}
            color={parent.color ?? t.colors.teal}
            title={parent.name}
            value={cap(parent.monthlyCapMinor)}
            chevron={false}
            right={
              <Icon
                name="pencil"
                size={18}
                color={t.colors.tealText}
                strokeWidth={2.25}
              />
            }
            onPress={() => nav.navigate('CategoryEdit', {categoryId})}
          />
        </Card>
      ) : null}
      <Card style={{overflow: 'hidden'}}>
        {subs.length === 0 ? (
          <Text variant="callout" color="ink2" style={{padding: 16}}>
            No subcategories yet. Tap + to add one.
          </Text>
        ) : (
          subs.map((c, i) => (
            <View key={c.id}>
              {i ? <Divider /> : null}
              <ListRow
                title={c.name}
                value={cap(c.monthlyCapMinor)}
                onPress={() => nav.navigate('CategoryEdit', {categoryId: c.id})}
              />
            </View>
          ))
        )}
      </Card>
    </ScrollView>
  );
}
