import React from 'react';
import {ScrollView, View} from 'react-native';
import {HeaderAddButton} from '~/components/HeaderAddButton';
import {Card} from '~/components/Card';
import {Divider, ListRow} from '~/components/ListRow';
import {SectionHeader} from '~/components/SectionHeader';
import {Text} from '~/components/Text';
import {useTheme} from '~/layout/ThemeProvider';
import {useNav} from '~/layout/useNav';
import {formatMoney} from '~/domain';
import {useData} from '~/stores/data';
import type {Category} from '~/db/schema';

const NewCategoryButton = () => (
  <HeaderAddButton label="New category" screen="CategoryEdit" params={{}} />
);

export function CategoriesScreen(): React.JSX.Element {
  const t = useTheme();
  const nav = useNav();
  const categories = useData(s => s.categories);
  const section = (title: string, type: 'expense' | 'income') => {
    const parents = categories.filter(c => c.type === type && !c.parentId);
    const row = (c: Category, sub: boolean) => (
      <View key={c.id}>
        <ListRow
          icon={sub ? undefined : c.icon ?? 'spark'}
          color={c.color ?? t.colors.teal}
          title={c.name}
          value={
            c.monthlyCapMinor
              ? `${formatMoney(c.monthlyCapMinor, {trimZeros: true})} cap`
              : undefined
          }
          onPress={() => nav.navigate('CategoryEdit', {categoryId: c.id})}
        />
      </View>
    );
    return (
      <View style={{gap: 6}}>
        <SectionHeader title={`${title} · ${parents.length}`} />
        <Card style={{overflow: 'hidden'}}>
          {parents.map((p, i) => (
            <View key={p.id}>
              {i ? <Divider /> : null}
              {row(p, false)}
              {categories
                .filter(c => c.parentId === p.id)
                .map(c => (
                  <View
                    key={c.id}
                    style={{
                      paddingLeft: 36,
                      backgroundColor: t.colors.surface2,
                    }}>
                    {row(c, true)}
                  </View>
                ))}
            </View>
          ))}
          {parents.length === 0 ? (
            <Text variant="callout" color="ink2" style={{padding: 16}}>
              No categories yet.
            </Text>
          ) : null}
        </Card>
      </View>
    );
  };
  React.useLayoutEffect(() => {
    nav.setOptions({headerRight: NewCategoryButton});
  }, [nav]);
  return (
    <ScrollView
      alwaysBounceVertical={false}
      style={{backgroundColor: t.colors.bg}}
      contentContainerStyle={{padding: 16, gap: 16, paddingBottom: 32}}>
      {section('Expense', 'expense')}
      {section('Income', 'income')}
    </ScrollView>
  );
}
