import React, {useState} from 'react';
import {Pressable} from 'react-native';
import {BottomSheet} from '../BottomSheet';
import {Icon} from '../Icon';
import {Text} from '../Text';
import {useTheme} from '~/layout/ThemeProvider';
import type {Category} from '~/db/schema';
import {GridCell, Grid} from './Grid';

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
