import React, {useState} from 'react';
import {Pressable, ScrollView, View} from 'react-native';
import {Icon} from '~/components/Icon';
import {MonthSwitcher} from '~/components/MonthSwitcher';
import {Screen} from '~/components/Screen';
import {Text} from '~/components/Text';
import {useTheme} from '~/layout/ThemeProvider';
import {
  DayRange,
  StatsMode,
  addDays,
  addMonths,
  monthLabel,
  monthPeriod,
  previousRange,
  rangeLabel,
  shiftMonth,
  todayLocal,
  weekRange,
  yearRange,
} from '~/domain';
import {BottomSheet} from '~/components/BottomSheet';
import {DateSheet} from '~/components/Pickers';
import {useData} from '~/stores/data';
import {useUi} from '~/stores/ui';
import {StatsPage, Tab} from './StatsPage';

const MODES: {value: StatsMode; label: string}[] = [
  {value: 'week', label: 'Weekly'},
  {value: 'month', label: 'Monthly'},
  {value: 'year', label: 'Annually'},
  {value: 'custom', label: 'Custom'},
];

/** Gallery-style pager over previous / current / next period; header stays fixed. */
export function StatsScreen(): React.JSX.Element {
  const t = useTheme();
  const month = useUi(s => s.month);
  const setMonth = useUi(s => s.setMonth);
  const {monthStartDay, weekStartDay} = useData(s => s.appSettings);
  const [tab, setTab] = useState<Tab>('expense');
  const [mode, setMode] = useState<StatsMode>('month');
  const [anchor, setAnchor] = useState(todayLocal());
  const [custom, setCustom] = useState<DayRange>(() =>
    monthPeriod(month, monthStartDay),
  );
  const [menu, setMenu] = useState(false);
  const [picking, setPicking] = useState<'start' | 'end' | null>(null);
  const [w, setW] = useState(0);
  const ref = React.useRef<React.ComponentRef<typeof ScrollView>>(null);

  const rangeAt = (off: number): DayRange => {
    switch (mode) {
      case 'week':
        return weekRange(anchor, weekStartDay, off);
      case 'year':
        return yearRange(anchor, off);
      case 'custom':
        return custom;
      default:
        return monthPeriod(shiftMonth(month, off), monthStartDay);
    }
  };
  const prevAt = (off: number): DayRange =>
    mode === 'custom' ? previousRange(custom) : rangeAt(off - 1);
  const label =
    mode === 'month' ? monthLabel(month) : rangeLabel(rangeAt(0), mode);
  const paged = mode !== 'custom';
  const step = (delta: number) => {
    if (mode === 'month') {
      setMonth(shiftMonth(month, delta));
    } else if (mode === 'week') {
      setAnchor(addDays(anchor, 7 * delta));
    } else if (mode === 'year') {
      setAnchor(addMonths(anchor, 12 * delta));
    }
  };

  React.useEffect(() => {
    if (w > 0) {
      ref.current?.scrollTo({x: w, animated: false});
    }
  }, [month, anchor, mode, w]);

  const page = (off: number) => (
    <StatsPage
      range={rangeAt(off)}
      prev={prevAt(off)}
      month={mode === 'month' ? shiftMonth(month, off) : null}
      tab={tab}
      setTab={setTab}
    />
  );

  return (
    <Screen>
      <View
        style={{height: 48, alignItems: 'center', justifyContent: 'center'}}>
        {mode === 'month' ? (
          <MonthSwitcher month={month} onChange={setMonth} hideArrows />
        ) : (
          <Text variant="bodyStrong" accessibilityRole="header">
            {label}
          </Text>
        )}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Period: ${
            MODES.find(m => m.value === mode)?.label
          }`}
          onPress={() => setMenu(true)}
          style={{
            position: 'absolute',
            right: 12,
            height: 36,
            paddingHorizontal: 12,
            borderRadius: 18,
            flexDirection: 'row',
            alignItems: 'center',
            gap: 4,
            backgroundColor: t.colors.surface,
          }}>
          <Text variant="caption" color="tealText">
            {MODES.find(m => m.value === mode)?.label}
          </Text>
          <Icon
            name="chevD"
            size={14}
            color={t.colors.tealText}
            strokeWidth={2.5}
          />
        </Pressable>
      </View>
      {mode === 'custom' ? (
        <View
          style={{
            flexDirection: 'row',
            gap: 10,
            paddingHorizontal: 16,
            paddingBottom: 8,
          }}>
          {(['start', 'end'] as const).map(k => (
            <Pressable
              key={k}
              accessibilityRole="button"
              accessibilityLabel={`${k === 'start' ? 'From' : 'To'} ${
                custom[k]
              }`}
              onPress={() => setPicking(k)}
              style={{
                flex: 1,
                minHeight: 44,
                justifyContent: 'center',
                paddingHorizontal: 12,
                borderRadius: t.radii.md,
                backgroundColor: t.colors.surface,
              }}>
              <Text variant="micro" color="ink2">
                {k === 'start' ? 'From' : 'To'}
              </Text>
              <Text variant="bodyStrong">{custom[k]}</Text>
            </Pressable>
          ))}
        </View>
      ) : null}
      <View style={{flex: 1}} onLayout={e => setW(e.nativeEvent.layout.width)}>
        {w > 0 && paged ? (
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
                step(idx - 1);
              }
            }}>
            {[-1, 0, 1].map(d => (
              <View key={d} style={{width: w}}>
                {page(d)}
              </View>
            ))}
          </ScrollView>
        ) : (
          page(0)
        )}
      </View>
      <BottomSheet
        visible={menu}
        title="Period"
        onClose={() => setMenu(false)}
        scroll={false}>
        <View style={{paddingBottom: 8}}>
          {MODES.map(m => (
            <Pressable
              key={m.value}
              accessibilityRole="button"
              accessibilityState={{selected: m.value === mode}}
              onPress={() => {
                setMode(m.value);
                setMenu(false);
                if (m.value === 'week' || m.value === 'year') {
                  setAnchor(todayLocal());
                }
              }}
              style={{
                minHeight: 52,
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                paddingHorizontal: 16,
                backgroundColor:
                  m.value === mode ? t.colors.tealSoft : 'transparent',
              }}>
              <Text variant="body">{m.label}</Text>
              {m.value === mode ? (
                <Icon
                  name="check"
                  size={18}
                  color={t.colors.tealText}
                  strokeWidth={2.5}
                />
              ) : null}
            </Pressable>
          ))}
        </View>
      </BottomSheet>
      <DateSheet
        visible={picking !== null}
        day={picking ? custom[picking] : custom.start}
        weekStartDay={weekStartDay}
        onClose={() => setPicking(null)}
        onSelect={d => {
          if (picking === 'start') {
            setCustom({start: d, end: d > custom.end ? d : custom.end});
          } else if (picking === 'end') {
            setCustom({start: d < custom.start ? d : custom.start, end: d});
          }
          setPicking(null);
        }}
      />
    </Screen>
  );
}
