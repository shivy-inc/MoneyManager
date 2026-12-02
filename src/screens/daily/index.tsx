import React from 'react';
import {View} from 'react-native';
import {FAB} from '~/components/FAB';
import {MonthSwitcher} from '~/components/MonthSwitcher';
import {Screen} from '~/components/Screen';
import {Segmented} from '~/components/Segmented';
import {useNav} from '~/layout/useNav';
import {todayLocal} from '~/domain';
import {useUiPick} from '~/stores/ui';
import {CalendarView} from './CalendarView';
import {DailyHeader} from './DailyHeader';
import {DailyList} from './DailyList';
import {SummaryCards} from './SummaryCards';

export function DailyScreen(): React.JSX.Element {
  const nav = useNav();
  const {month, setMonth, view, setView} = useUiPick(
    'month',
    'setMonth',
    'view',
    'setView',
  );
  return (
    <Screen>
      <View
        style={{
          height: 48,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
        }}>
        <MonthSwitcher month={month} onChange={setMonth} hideArrows />
      </View>
      <View style={{paddingHorizontal: 16, paddingTop: 6, paddingBottom: 12}}>
        <SummaryCards />
      </View>
      <View style={{paddingHorizontal: 16, paddingBottom: 12}}>
        <Segmented
          value={view}
          onChange={setView}
          options={[
            {value: 'list', label: 'List', icon: 'list'},
            {value: 'calendar', label: 'Calendar', icon: 'cal'},
          ]}
        />
      </View>
      <View style={{flex: 1}}>
        {view === 'list' ? (
          <>
            <DailyHeader />
            <DailyList />
          </>
        ) : (
          <CalendarView />
        )}
        <FAB onPress={() => nav.navigate('TxEdit', {day: todayLocal()})} />
      </View>
    </Screen>
  );
}
