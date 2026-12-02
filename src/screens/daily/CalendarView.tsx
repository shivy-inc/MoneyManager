import React, {useMemo, useState} from 'react';
import {Pressable, ScrollView, View} from 'react-native';
import {BottomSheet} from '~/components/BottomSheet';
import {Button} from '~/components/Button';
import {Card} from '~/components/Card';
import {Text} from '~/components/Text';
import {TxRow} from '~/components/TxRow';
import {useTheme} from '~/layout/ThemeProvider';
import {useNav} from '~/layout/useNav';
import {
  calendarGrid,
  dailyTotals,
  formatCompact,
  longDayLabel,
  todayLocal,
  weekdayLabels,
} from '~/domain';
import {useData} from '~/stores/data';
import {useUi} from '~/stores/ui';
import {shiftMonth} from '~/domain';

function CalendarMonth({month}: {month: string}): React.JSX.Element {
  const t = useTheme();
  const nav = useNav();
  const weekStartDay = useData(s => s.appSettings.weekStartDay);
  const allTx = useData(s => s.transactions);
  const [selected, setSelected] = useState<string | null>(null);
  const today = todayLocal();

  // Grid shows the calendar month of the label; totals use every transaction on each shown day.
  const grid = useMemo(
    () => calendarGrid(month, weekStartDay),
    [month, weekStartDay],
  );
  const totals = useMemo(() => dailyTotals(allTx), [allTx]);
  const dayTx = useMemo(
    () => (selected ? allTx.filter(x => x.day === selected) : []),
    [allTx, selected],
  );

  return (
    <ScrollView
      alwaysBounceVertical={false}
      contentContainerStyle={{
        paddingHorizontal: 16,
        paddingBottom: 96,
        gap: 12,
      }}>
      <Card style={{padding: 8}}>
        <View style={{flexDirection: 'row'}}>
          {weekdayLabels(weekStartDay).map(l => (
            <Text
              key={l}
              variant="micro"
              color="ink2"
              style={{flex: 1, textAlign: 'center', paddingVertical: 6}}>
              {l}
            </Text>
          ))}
        </View>
        {grid.map((row, r) => (
          <View key={r} style={{flexDirection: 'row'}}>
            {row.map(cell => {
              const tot = totals.get(cell.day);
              const isToday = cell.day === today;
              return (
                <Pressable
                  key={cell.day}
                  accessibilityRole="button"
                  accessibilityLabel={longDayLabel(cell.day)}
                  onPress={() => setSelected(cell.day)}
                  style={{
                    flex: 1,
                    height: 58,
                    alignItems: 'center',
                    paddingTop: 4,
                    borderRadius: 8,
                    backgroundColor: isToday
                      ? t.colors.tealSoft
                      : 'transparent',
                    opacity: cell.inMonth ? 1 : 0.35,
                  }}>
                  <Text
                    variant="caption"
                    color={isToday ? 'tealText' : 'ink'}
                    style={{
                      fontWeight: isToday ? t.fonts.bold : t.fonts.medium,
                    }}>
                    {Number(cell.day.slice(8))}
                  </Text>
                  {tot?.income ? (
                    <Text variant="micro" color="blue" numberOfLines={1}>
                      {formatCompact(tot.income)}
                    </Text>
                  ) : null}
                  {tot?.expense ? (
                    <Text variant="micro" color="redText" numberOfLines={1}>
                      {formatCompact(tot.expense)}
                    </Text>
                  ) : null}
                </Pressable>
              );
            })}
          </View>
        ))}
      </Card>
      <BottomSheet
        visible={selected !== null}
        title={selected ? longDayLabel(selected) : ''}
        onClose={() => setSelected(null)}>
        {dayTx.length === 0 ? (
          <Text
            variant="callout"
            color="ink2"
            style={{paddingHorizontal: 16, paddingBottom: 8}}>
            No transactions on this day.
          </Text>
        ) : (
          dayTx.map(x => (
            <TxRow
              key={x.id}
              tx={x}
              onPress={() => {
                setSelected(null);
                nav.navigate('TxEdit', {transactionId: x.id});
              }}
            />
          ))
        )}
        <View style={{padding: 16}}>
          <Button
            label={selected ? `Add on ${longDayLabel(selected)}` : 'Add'}
            onPress={() => {
              const day = selected ?? today;
              setSelected(null);
              nav.navigate('TxEdit', {day});
            }}
          />
        </View>
      </BottomSheet>
    </ScrollView>
  );
}

/** Fixed summary + gallery-style pager over previous / current / next month. */
export function CalendarView(): React.JSX.Element {
  const month = useUi(s => s.month);
  const setMonth = useUi(s => s.setMonth);
  const [w, setW] = useState(0);
  const ref = React.useRef<React.ComponentRef<typeof ScrollView>>(null);
  React.useEffect(() => {
    if (w > 0) {
      ref.current?.scrollTo({x: w, animated: false});
    }
  }, [month, w]);
  return (
    <View style={{flex: 1}}>
      <View style={{flex: 1}} onLayout={e => setW(e.nativeEvent.layout.width)}>
        {w > 0 ? (
          <ScrollView
            ref={ref}
            horizontal
            pagingEnabled
            directionalLockEnabled
            showsHorizontalScrollIndicator={false}
            contentOffset={{x: w, y: 0}}
            onMomentumScrollEnd={e => {
              const idx = Math.round(e.nativeEvent.contentOffset.x / w);
              if (idx !== 1) {
                setMonth(shiftMonth(month, idx - 1));
              }
            }}>
            {[-1, 0, 1].map(d => (
              <View key={d} style={{width: w}}>
                <CalendarMonth month={shiftMonth(month, d)} />
              </View>
            ))}
          </ScrollView>
        ) : (
          <CalendarMonth month={month} />
        )}
      </View>
    </View>
  );
}
