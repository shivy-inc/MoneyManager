import React from 'react';
import {Pressable, ScrollView, View} from 'react-native';
import {Card} from '~/components/Card';
import {HeaderAddButton} from '~/components/HeaderAddButton';
import {IconTile} from '~/components/IconTile';
import {SectionHeader} from '~/components/SectionHeader';
import {Text} from '~/components/Text';
import {useTheme} from '~/layout/ThemeProvider';
import {useNav} from '~/layout/useNav';
import {useData} from '~/stores/data';

const NewCategoryButton = () => (
  <HeaderAddButton label="New category" screen="CategoryEdit" params={{}} />
);

const COLS = 3;

/** Parent categories as a grid; tapping one opens its subcategory list. */
export function CategoriesScreen(): React.JSX.Element {
  const t = useTheme();
  const nav = useNav();
  const categories = useData(s => s.categories);

  const section = (title: string, type: 'expense' | 'income') => {
    const parents = categories.filter(c => c.type === type && !c.parentId);
    return (
      <View style={{gap: 6}}>
        <SectionHeader title={`${title} · ${parents.length}`} />
        {parents.length === 0 ? (
          <Text variant="callout" color="ink2" style={{padding: 4}}>
            No categories yet.
          </Text>
        ) : (
          <View style={{flexDirection: 'row', flexWrap: 'wrap', gap: 10}}>
            {parents.map(p => {
              const subs = categories.filter(c => c.parentId === p.id).length;
              return (
                <Pressable
                  key={p.id}
                  accessibilityRole="button"
                  accessibilityLabel={`${p.name}, ${subs} subcategories`}
                  onPress={() =>
                    nav.navigate('CategorySubs', {categoryId: p.id})
                  }
                  style={{width: `${100 / COLS - 2.4}%`}}>
                  <Card
                    style={{
                      minHeight: 104,
                      padding: 10,
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: 8,
                    }}>
                    <IconTile
                      icon={p.icon ?? 'spark'}
                      color={p.color ?? t.colors.teal}
                    />
                    <Text
                      variant="subhead"
                      numberOfLines={2}
                      style={{textAlign: 'center'}}>
                      {p.name}
                    </Text>
                    <Text variant="micro" color="ink2">
                      {subs} sub
                    </Text>
                  </Card>
                </Pressable>
              );
            })}
          </View>
        )}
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
