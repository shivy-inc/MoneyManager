import React, {useState} from 'react';
import {Pressable, ScrollView, View} from 'react-native';
import {useRoute} from '@react-navigation/native';
import {Button} from '~/components/Button';
import {Icon} from '~/components/Icon';
import {Segmented} from '~/components/Segmented';
import {Text} from '~/components/Text';
import {TextField} from '~/components/TextField';
import {
  CATEGORY_ICONS,
  EXPENSE_PALETTE,
  INCOME_COLOR,
} from '~/constants/categoryStyle';
import {useTheme} from '~/layout/ThemeProvider';
import {useNav} from '~/layout/useNav';
import {minorToInput, parseAmount} from '~/domain';
import {useDataPick} from '~/stores/data';
import {CategorySheet} from '~/components/Pickers';
import {DeleteCategorySheets} from './DeleteCategorySheets';
import {PhotoPicker} from './PhotoPicker';

export function CategoryEditScreen(): React.JSX.Element {
  const t = useTheme();
  const nav = useNav();
  const params = (useRoute().params ?? {}) as {
    categoryId?: number;
    parentId?: number;
  };
  const {categories, saveCategory} = useDataPick('categories', 'saveCategory');
  const existing = params.categoryId
    ? categories.find(c => c.id === params.categoryId)
    : undefined;

  const [name, setName] = useState(existing?.name ?? '');
  const [type, setType] = useState<'expense' | 'income'>(
    existing?.type ?? 'expense',
  );
  const [parentId, setParentId] = useState<number | null>(
    existing?.parentId ?? params.parentId ?? null,
  );
  const [color, setColor] = useState(existing?.color ?? EXPENSE_PALETTE[0]);
  const [icon, setIcon] = useState(existing?.icon ?? 'spark');
  const [cap, setCap] = useState(
    existing?.monthlyCapMinor ? minorToInput(existing.monthlyCapMinor) : '',
  );
  const [sheet, setSheet] = useState<'parent' | 'delete' | null>(null);
  const [error, setError] = useState<string | null>(null);

  const parent = parentId ? categories.find(c => c.id === parentId) : undefined;
  const effType = parent?.type ?? type;
  const hasSubs = existing
    ? categories.some(c => c.parentId === existing.id)
    : false;

  const save = async () => {
    if (!name.trim()) {
      return setError('Enter a name.');
    }
    const capMinor = cap.trim() ? parseAmount(cap) : null;
    if (cap.trim() && !capMinor) {
      return setError('Enter a valid monthly cap.');
    }
    await saveCategory(existing?.id ?? null, {
      name,
      type: effType,
      parentId,
      icon,
      color: effType === 'income' ? INCOME_COLOR : color,
      monthlyCapMinor: effType === 'expense' ? capMinor : null,
    });
    nav.goBack();
  };

  return (
    <ScrollView
      automaticallyAdjustKeyboardInsets
      keyboardDismissMode="interactive"
      alwaysBounceVertical={false}
      style={{backgroundColor: t.colors.bg}}
      contentContainerStyle={{padding: 16, gap: 16, paddingBottom: 40}}
      keyboardShouldPersistTaps="handled">
      <TextField
        label="Name"
        value={name}
        onChangeText={setName}
        placeholder="e.g. Groceries"
      />
      {!parent && !existing?.parentId ? (
        <View style={{gap: 6}}>
          <Text variant="caption" color="ink2">
            Type
          </Text>
          <Segmented
            value={type}
            onChange={setType}
            options={[
              {value: 'expense', label: 'Expense'},
              {value: 'income', label: 'Income'},
            ]}
          />
        </View>
      ) : null}
      <View style={{gap: 6}}>
        <Text variant="caption" color="ink2">
          Parent category
        </Text>
        <Pressable
          accessibilityRole="button"
          onPress={() => setSheet('parent')}
          disabled={hasSubs}
          style={{
            minHeight: 48,
            flexDirection: 'row',
            alignItems: 'center',
            paddingHorizontal: 12,
            backgroundColor: t.colors.surface,
            borderWidth: 1,
            borderColor: t.colors.line,
            borderRadius: t.radii.md,
          }}>
          <Text
            variant="body"
            style={{flex: 1}}
            color={hasSubs ? 'ink3' : 'ink'}>
            {parent ? parent.name : 'None · top level'}
          </Text>
          <Icon name="chevD" size={18} color={t.colors.ink3} />
        </Pressable>
      </View>
      {effType === 'expense' ? (
        <View style={{gap: 8}}>
          <Text variant="caption" color="ink2">
            Colour
          </Text>
          <View style={{flexDirection: 'row', flexWrap: 'wrap', gap: 10}}>
            {EXPENSE_PALETTE.map(c => (
              <Pressable
                key={c}
                accessibilityRole="button"
                accessibilityLabel={`Colour ${c}`}
                accessibilityState={{selected: c === color}}
                onPress={() => setColor(c)}
                style={{
                  width: 44,
                  height: 44,
                  borderRadius: 22,
                  backgroundColor: c,
                  alignItems: 'center',
                  justifyContent: 'center',
                  borderWidth: c === color ? 3 : 0,
                  borderColor: t.colors.ink,
                }}>
                {c === color ? (
                  <Icon
                    name="check"
                    size={18}
                    color="#FFFFFF"
                    strokeWidth={3}
                  />
                ) : null}
              </Pressable>
            ))}
          </View>
        </View>
      ) : null}
      <View style={{gap: 8}}>
        <Text variant="caption" color="ink2">
          Icon
        </Text>
        <View style={{flexDirection: 'row', flexWrap: 'wrap', gap: 10}}>
          {CATEGORY_ICONS.map(i => (
            <Pressable
              key={i}
              accessibilityRole="button"
              accessibilityLabel={`Icon ${i}`}
              accessibilityState={{selected: i === icon}}
              onPress={() => setIcon(i)}
              style={{
                width: 44,
                height: 44,
                borderRadius: 12,
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor:
                  i === icon ? t.colors.tealSoft : t.colors.surface,
                borderWidth: 1,
                borderColor: i === icon ? t.colors.teal : t.colors.line,
              }}>
              <Icon
                name={i}
                size={22}
                color={i === icon ? t.colors.tealText : t.colors.ink2}
              />
            </Pressable>
          ))}
        </View>
      </View>
      <PhotoPicker
        icon={icon}
        color={color}
        onPick={setIcon}
        onRemove={() => setIcon('spark')}
      />
      {effType === 'expense' ? (
        <TextField
          label="Monthly cap (optional)"
          value={cap}
          onChangeText={setCap}
          keyboardType="decimal-pad"
          placeholder="No cap"
        />
      ) : null}
      {error ? (
        <Text variant="callout" color="redText" accessibilityRole="alert">
          {error}
        </Text>
      ) : null}
      <View style={{flexDirection: 'row', gap: 10}}>
        {existing ? (
          <Button
            label="Delete"
            kind="secondary"
            onPress={() => setSheet('delete')}
            style={{flex: 1}}
          />
        ) : null}
        <Button
          label="Cancel"
          kind="secondary"
          onPress={() => nav.goBack()}
          style={{flex: 1}}
        />
        <Button label="Save" onPress={save} style={{flex: 1}} />
      </View>

      <CategorySheet
        visible={sheet === 'parent'}
        type={type}
        categories={categories}
        selectedId={parentId}
        excludeId={existing?.id}
        allowNone
        topLevelOnly
        onClose={() => setSheet(null)}
        onSelect={id => {
          // only top-level categories can be parents
          const picked = id ? categories.find(c => c.id === id) : undefined;
          setParentId(picked ? picked.parentId ?? picked.id : null);
          setSheet(null);
        }}
      />
      {existing ? (
        <DeleteCategorySheets
          category={existing}
          visible={sheet === 'delete'}
          onClose={() => setSheet(null)}
          onDeleted={() => nav.goBack()}
        />
      ) : null}
    </ScrollView>
  );
}
