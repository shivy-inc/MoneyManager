import React, {useState} from 'react';
import {Pressable} from 'react-native';
import {BottomSheet} from '../BottomSheet';
import {Icon} from '../Icon';
import {Text} from '../Text';
import {useTheme} from '~/layout/ThemeProvider';
import type {Account} from '~/db/schema';
import {ACCOUNT_GROUPS} from '~/constants/accountGroups';
import {GridCell, Grid} from './Grid';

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
