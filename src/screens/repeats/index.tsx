import React from 'react';
import {ScrollView} from 'react-native';
import {Card} from '~/components/Card';
import {EmptyState} from '~/components/EmptyState';
import {Divider, ListRow} from '~/components/ListRow';
import {useTheme} from '~/layout/ThemeProvider';
import {formatMoney} from '~/domain';
import {HeaderAddButton} from '~/components/HeaderAddButton';
import {useNav} from '~/layout/useNav';
import {useDataPick} from '~/stores/data';

const NewRepeatButton = () => (
  <HeaderAddButton label="New repeat" screen="RepeatEdit" params={{}} />
);

export function RepeatsScreen(): React.JSX.Element {
  const t = useTheme();
  const nav = useNav();
  React.useLayoutEffect(() => {
    nav.setOptions({headerRight: NewRepeatButton});
  }, [nav]);
  const {recurrences, categories} = useDataPick('recurrences', 'categories');
  const cat = new Map(categories.map(c => [c.id, c.name]));
  if (recurrences.length === 0) {
    return (
      <EmptyState
        icon="repeat"
        title="No repeats"
        body="Tap + to add one, or turn on Repeat when adding a transaction."
      />
    );
  }
  return (
    <ScrollView
      alwaysBounceVertical={false}
      style={{backgroundColor: t.colors.bg}}
      contentContainerStyle={{padding: 16}}>
      <Card style={{overflow: 'hidden'}}>
        {recurrences.map((r, i) => (
          <React.Fragment key={r.id}>
            {i ? <Divider /> : null}
            <ListRow
              icon="repeat"
              title={
                r.description ||
                (r.categoryId ? cat.get(r.categoryId) : undefined) ||
                'Repeat'
              }
              subtitle={`Every ${r.every} month${
                r.every > 1 ? 's' : ''
              } · next ${r.nextDate}`}
              value={formatMoney(
                r.type === 'expense' ? -r.amountMinor : r.amountMinor,
              )}
              onPress={() => nav.navigate('RepeatEdit', {recurrenceId: r.id})}
            />
          </React.Fragment>
        ))}
      </Card>
    </ScrollView>
  );
}
