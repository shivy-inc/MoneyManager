import React from 'react';
import * as S from '~/screens';
import {setParams} from '~/test-utils/navMock';
import {render, resetScreens} from '~/test-utils/screens';

jest.mock(
  '@react-navigation/native',
  () => require('~/test-utils/navMock').navMock,
);

describe('categories screens', () => {
  beforeEach(resetScreens);

  it('Categories grid and subcategory list', async () => {
    const grid = (await render(<S.CategoriesScreen />)).text;
    expect(grid).toContain('Housing');
    expect(grid).toContain('1 sub');
    expect(grid).not.toContain('Rent');
    setParams({categoryId: 1});
    const subs = (await render(<S.CategorySubsScreen />)).text;
    expect(subs).toContain('Housing');
    expect(subs).not.toContain('Edit Housing');
    expect(subs).toContain('Rent');
  });
  it('CategoryEdit: new and existing', async () => {
    expect((await render(<S.CategoryEditScreen />)).text).toContain(
      'Parent category',
    );
    setParams({categoryId: 3});
    const t = (await render(<S.CategoryEditScreen />)).text;
    expect(t).toContain('Monthly cap');
  });
});
