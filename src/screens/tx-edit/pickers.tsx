import React, {useState} from 'react';
import {Pressable, View} from 'react-native';
import {BottomSheet} from '~/components/BottomSheet';
import {Card} from '~/components/Card';
import {Icon} from '~/components/Icon';
import {IconTile} from '~/components/IconTile';
import {Text} from '~/components/Text';
import {useTheme} from '~/layout/ThemeProvider';
import {
  calendarGrid,
  monthKey,
  monthLabel,
  shiftMonth,
  todayLocal,
  weekdayLabels,
} from '~/domain';
import type {Account, Category} from '~/db/schema';

const COLS = 3;

/** Picker tile — same look as the Categories screen grid (card + icon tile + name). */
function GridCell({
  label,
  icon,
  color,
  sub,
  selected,
  onPress,
}: {
  label: string;
  icon: string;
  color: string;
  sub?: string;
  selected: boolean;
  onPress: () => void;
}): React.JSX.Element {
  const t = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={sub ? `${label}, ${sub}` : label}
      accessibilityState={{selected}}
      onPress={onPress}
      style={{width: `${100 / COLS - 2.4}%`}}>
      <Card
        style={{
          minHeight: 96,
          padding: 8,
          alignItems: 'center',
          justifyContent: 'center',
          gap: 6,
          borderWidth: 1.5,
          borderColor: selected ? t.colors.teal : 'transparent',
          backgroundColor: selected ? t.colors.tealSoft : t.colors.surface2,
        }}>
        <IconTile icon={icon} color={color} size={32} />
        <Text
          variant="subhead"
          color={selected ? 'tealText' : 'ink'}
          numberOfLines={2}
          style={{textAlign: 'center'}}>
          {label}
        </Text>
        {sub ? (
          <Text variant="micro" color="ink2">
            {sub}
          </Text>
        ) : null}
      </Card>
    </Pressable>
  );
}

function Grid({children}: {children: React.ReactNode}): React.JSX.Element {
  return (
    <View
      style={{
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 10,
        paddingHorizontal: 16,
        paddingBottom: 16,
      }}>
      {children}
    </View>
  );
}

export function CategorySheet({
  visible,
  type,
  categories,
  selectedId,
  excludeId,
  onClose,
  onSelect,
  allowNone,
  topLevelOnly,
}: {
  visible: boolean;
  type: 'expense' | 'income';
  categories: Category[];
  selectedId: number | null;
  excludeId?: number | null;
  onClose: () => void;
  onSelect: (id: number | null) => void;
  allowNone?: boolean;
  /** Only list top-level categories (used when choosing a parent). */
  topLevelOnly?: boolean;
}): React.JSX.Element {
  const t = useTheme();
  // Parent whose subcategories are showing; null = top-level grid.
  const [openId, setOpenId] = useState<number | null>(null);
  React.useEffect(() => {
    if (visible) {
      setOpenId(null);
    }
  }, [visible]);
  const parents = categories.filter(
    c => c.type === type && !c.parentId && c.id !== excludeId,
  );
  const subsOf = (id: number) =>
    topLevelOnly
      ? []
      : categories.filter(c => c.parentId === id && c.id !== excludeId);
  const selected = categories.find(c => c.id === selectedId);
  const open = categories.find(c => c.id === openId);
  const subs = open ? subsOf(open.id) : [];

  return (
    <BottomSheet visible={visible} title="Category" onClose={onClose}>
      {open ? (
        <>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Back to categories"
            onPress={() => setOpenId(null)}
            style={{
              minHeight: 44,
              flexDirection: 'row',
              alignItems: 'center',
              gap: 6,
              paddingHorizontal: 12,
            }}>
            <Icon
              name="chevL"
              size={18}
              color={t.colors.tealText}
              strokeWidth={2.25}
            />
            <Text variant="bodyStrong" color="tealText">
              {open.name}
            </Text>
          </Pressable>
          <Grid>
            <GridCell
              label={`All ${open.name}`}
              icon={open.icon ?? 'spark'}
              color={open.color ?? t.colors.teal}
              selected={selectedId === open.id}
              onPress={() => onSelect(open.id)}
            />
            {subs.map(c => (
              <GridCell
                key={c.id}
                label={c.name}
                icon={c.icon ?? open.icon ?? 'spark'}
                color={c.color ?? open.color ?? t.colors.teal}
                selected={c.id === selectedId}
                onPress={() => onSelect(c.id)}
              />
            ))}
          </Grid>
        </>
      ) : (
        <Grid>
          {allowNone ? (
            <GridCell
              label="None (top level)"
              icon="grid"
              color={t.colors.ink3}
              selected={selectedId === null}
              onPress={() => onSelect(null)}
            />
          ) : null}
          {parents.map(p => {
            const n = subsOf(p.id).length;
            const hasSubs = n > 0;
            return (
              <GridCell
                key={p.id}
                label={p.name}
                icon={p.icon ?? 'spark'}
                color={p.color ?? t.colors.teal}
                sub={hasSubs ? `${n} sub` : undefined}
                selected={p.id === selectedId || selected?.parentId === p.id}
                onPress={() => (hasSubs ? setOpenId(p.id) : onSelect(p.id))}
              />
            );
          })}
        </Grid>
      )}
    </BottomSheet>
  );
}

/** Account groups (the account "categories"); accounts sit inside these by kind. */
const ACCOUNT_GROUPS: {kinds: string[]; title: string; icon: string}[] = [
  {kinds: ['cash'], title: 'Cash', icon: 'wallet'},
  {kinds: ['bank', 'savings'], title: 'Bank accounts', icon: 'dollar'},
  {kinds: ['card'], title: 'Credit cards', icon: 'sheet'},
  {kinds: ['other'], title: 'Other', icon: 'grid'},
];

export function AccountSheet({
  visible,
  title,
  accounts,
  selectedId,
  onClose,
  onSelect,
}: {
  visible: boolean;
  title: string;
  accounts: Account[];
  selectedId: number | null;
  onClose: () => void;
  onSelect: (id: number) => void;
}): React.JSX.Element {
  const t = useTheme();
  // Group whose accounts are showing; null = group grid.
  const [openGroup, setOpenGroup] = useState<string | null>(null);
  React.useEffect(() => {
    if (visible) {
      setOpenGroup(null);
    }
  }, [visible]);
  const groups = ACCOUNT_GROUPS.map(g => ({
    ...g,
    list: accounts.filter(a => g.kinds.includes(a.kind)),
  })).filter(g => g.list.length > 0);
  const selected = accounts.find(a => a.id === selectedId);
  const open = groups.find(g => g.title === openGroup);

  return (
    <BottomSheet visible={visible} title={title} onClose={onClose}>
      {open ? (
        <>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Back to account groups"
            onPress={() => setOpenGroup(null)}
            style={{
              minHeight: 44,
              flexDirection: 'row',
              alignItems: 'center',
              gap: 6,
              paddingHorizontal: 12,
            }}>
            <Icon
              name="chevL"
              size={18}
              color={t.colors.tealText}
              strokeWidth={2.25}
            />
            <Text variant="bodyStrong" color="tealText">
              {open.title}
            </Text>
          </Pressable>
          <Grid>
            {open.list.map(a => (
              <GridCell
                key={a.id}
                label={a.name}
                icon={open.icon}
                color={a.color ?? t.colors.teal}
                selected={a.id === selectedId}
                onPress={() => onSelect(a.id)}
              />
            ))}
          </Grid>
        </>
      ) : (
        <Grid>
          {groups.map(g => {
            const single = g.list.length === 1;
            return (
              <GridCell
                key={g.title}
                label={g.title}
                icon={g.icon}
                color={
                  single ? g.list[0].color ?? t.colors.teal : t.colors.teal
                }
                sub={single ? g.list[0].name : `${g.list.length} accounts`}
                selected={!!selected && g.kinds.includes(selected.kind)}
                onPress={() =>
                  single ? onSelect(g.list[0].id) : setOpenGroup(g.title)
                }
              />
            );
          })}
        </Grid>
      )}
    </BottomSheet>
  );
}

export function DateSheet({
  visible,
  day,
  weekStartDay,
  onClose,
  onSelect,
}: {
  visible: boolean;
  day: string;
  weekStartDay: number;
  onClose: () => void;
  onSelect: (day: string) => void;
}): React.JSX.Element {
  const t = useTheme();
  const [month, setMonth] = useState(monthKey(day));
  React.useEffect(() => {
    if (visible) {
      setMonth(monthKey(day));
    }
  }, [visible, day]);
  const grid = calendarGrid(month, weekStartDay);
  const today = todayLocal();
  return (
    <BottomSheet
      visible={visible}
      title="Date"
      onClose={onClose}
      scroll={false}>
      <View style={{paddingHorizontal: 12, paddingBottom: 12}}>
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Previous month"
            onPress={() => setMonth(shiftMonth(month, -1))}
            style={{
              width: 44,
              height: 44,
              alignItems: 'center',
              justifyContent: 'center',
            }}>
            <Icon
              name="chevL"
              size={20}
              color={t.colors.ink2}
              strokeWidth={2.25}
            />
          </Pressable>
          <Text variant="bodyStrong">{monthLabel(month)}</Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Next month"
            onPress={() => setMonth(shiftMonth(month, 1))}
            style={{
              width: 44,
              height: 44,
              alignItems: 'center',
              justifyContent: 'center',
            }}>
            <Icon
              name="chevR"
              size={20}
              color={t.colors.ink2}
              strokeWidth={2.25}
            />
          </Pressable>
        </View>
        <View style={{flexDirection: 'row'}}>
          {weekdayLabels(weekStartDay).map(l => (
            <Text
              key={l}
              variant="micro"
              color="ink2"
              style={{flex: 1, textAlign: 'center'}}>
              {l}
            </Text>
          ))}
        </View>
        {grid.map((r, i) => (
          <View key={i} style={{flexDirection: 'row'}}>
            {r.map(c => {
              const on = c.day === day;
              return (
                <Pressable
                  key={c.day}
                  accessibilityRole="button"
                  accessibilityLabel={c.day}
                  accessibilityState={{selected: on}}
                  onPress={() => onSelect(c.day)}
                  style={{
                    flex: 1,
                    height: 44,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}>
                  <View
                    style={{
                      width: 38,
                      height: 38,
                      borderRadius: 19,
                      alignItems: 'center',
                      justifyContent: 'center',
                      backgroundColor: on
                        ? t.colors.primary
                        : c.day === today
                        ? t.colors.tealSoft
                        : 'transparent',
                      opacity: c.inMonth ? 1 : 0.35,
                    }}>
                    <Text variant="callout" color={on ? 'onPrimary' : 'ink'}>
                      {Number(c.day.slice(8))}
                    </Text>
                  </View>
                </Pressable>
              );
            })}
          </View>
        ))}
        <Pressable
          accessibilityRole="button"
          onPress={() => onSelect(today)}
          style={{
            minHeight: 44,
            alignItems: 'center',
            justifyContent: 'center',
          }}>
          <Text variant="bodyStrong" color="tealText">
            Today
          </Text>
        </Pressable>
      </View>
    </BottomSheet>
  );
}
