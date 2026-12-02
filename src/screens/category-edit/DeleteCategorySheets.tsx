import React, {useMemo, useState} from 'react';
import {Alert, Pressable, View} from 'react-native';
import {BottomSheet} from '~/components/BottomSheet';
import {Button} from '~/components/Button';
import {Icon} from '~/components/Icon';
import {Text} from '~/components/Text';
import {useTheme} from '~/layout/ThemeProvider';
import {useDataPick} from '~/stores/data';
import {CategorySheet} from '~/components/Pickers';
import type {Category} from '~/db/schema';

/** Delete confirmation for a category (and its subs), with the "move transactions to" picker. */
export function DeleteCategorySheets({
  category,
  visible,
  onClose,
  onDeleted,
}: {
  category: Category;
  visible: boolean;
  onClose: () => void;
  onDeleted: () => void;
}): React.JSX.Element {
  const t = useTheme();
  const {categories, transactions, deleteCategory} = useDataPick(
    'categories',
    'transactions',
    'deleteCategory',
  );
  const [moveTo, setMoveTo] = useState<number | null>(null);
  const [step, setStep] = useState<'move' | null>(null);
  // Start fresh each time the sheet opens.
  React.useEffect(() => {
    if (visible) {
      setMoveTo(null);
      setStep(null);
    }
  }, [visible]);
  const family = useMemo(
    () => [
      category.id,
      ...categories.filter(c => c.parentId === category.id).map(c => c.id),
    ],
    [categories, category],
  );
  const affected = useMemo(
    () =>
      transactions.filter(
        x => x.categoryId !== null && family.includes(x.categoryId),
      ).length,
    [transactions, family],
  );

  const confirmDelete = async () => {
    if (affected > 0 && moveTo === null) {
      return Alert.alert(
        'Choose a category',
        'Pick where the transactions should go.',
      );
    }
    await deleteCategory(category.id, moveTo);
    setStep(null);
    onClose();
    onDeleted();
  };

  const moveTarget = moveTo ? categories.find(c => c.id === moveTo) : undefined;

  return (
    <>
      <BottomSheet
        visible={visible && step !== 'move'}
        title={`Delete ${category.name}?`}
        onClose={onClose}>
        <View style={{padding: 16, gap: 12}}>
          {affected > 0 ? (
            <>
              <Text variant="callout" color="ink2">
                Move {affected} transaction{affected === 1 ? '' : 's'} to
              </Text>
              <Pressable
                accessibilityRole="button"
                onPress={() => setStep('move')}
                style={{
                  minHeight: 48,
                  flexDirection: 'row',
                  alignItems: 'center',
                  paddingHorizontal: 12,
                  backgroundColor: t.colors.surface2,
                  borderRadius: t.radii.md,
                }}>
                <Text
                  variant="body"
                  style={{flex: 1}}
                  color={moveTarget ? 'ink' : 'ink3'}>
                  {moveTarget?.name ?? 'Choose a category'}
                </Text>
                <Icon name="chevD" size={18} color={t.colors.ink3} />
              </Pressable>
              <Text variant="footnote" color="ink2">
                Required, so no transaction is left without a category.
              </Text>
            </>
          ) : (
            <Text variant="callout" color="ink2">
              No transactions use this category.
            </Text>
          )}
          <Button
            kind="danger"
            label={
              family.length > 1
                ? `Delete ${family.length} categories`
                : 'Delete category'
            }
            onPress={confirmDelete}
          />
          <Button kind="secondary" label="Cancel" onPress={onClose} />
        </View>
      </BottomSheet>
      <CategorySheet
        visible={visible && step === 'move'}
        type={category.type}
        categories={categories}
        selectedId={moveTo}
        excludeId={category.id}
        onClose={() => setStep(null)}
        onSelect={id => {
          setMoveTo(id);
          setStep(null);
        }}
      />
    </>
  );
}
