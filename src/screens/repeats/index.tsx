import React from 'react';
import {Alert, ScrollView} from 'react-native';
import {Card} from '~/components/Card';
import {EmptyState} from '~/components/EmptyState';
import {Divider, ListRow} from '~/components/ListRow';
import {useTheme} from '~/layout/ThemeProvider';
import {formatMoney} from '~/domain';
import {getDb} from '~/db/client';
import {AnyDb, deleteRecurrence} from '~/api/repo';
import {useData} from '~/stores/data';

export function RepeatsScreen(): React.JSX.Element {
  const t = useTheme();
  const {recurrences, categories, reload} = useData();
  const cat = new Map(categories.map(c => [c.id, c.name]));
  if (recurrences.length === 0) {
    return (
      <EmptyState
        icon="repeat"
        title="No repeats"
        body="Turn on Repeat when adding a transaction and it is created for you each month."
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
              onPress={() =>
                Alert.alert(
                  'Stop this repeat?',
                  'Past transactions stay; no new ones will be created.',
                  [
                    {text: 'Keep', style: 'cancel'},
                    {
                      text: 'Stop repeat',
                      style: 'destructive',
                      onPress: async () => {
                        await deleteRecurrence(
                          getDb() as unknown as AnyDb,
                          r.id,
                        );
                        await reload();
                      },
                    },
                  ],
                )
              }
            />
          </React.Fragment>
        ))}
      </Card>
    </ScrollView>
  );
}
