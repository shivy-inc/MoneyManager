import React from 'react';
import * as S from '~/screens';
import {setParams} from '~/test-utils/navMock';
import {render, resetScreens} from '~/test-utils/screens';

jest.mock(
  '@react-navigation/native',
  () => require('~/test-utils/navMock').navMock,
);

describe('stats screens', () => {
  beforeEach(resetScreens);

  it('Stats expense: caps over / near / under', async () => {
    const {text} = await render(<S.StatsScreen />);
    expect(text).toContain('Housing takes 64% of spending.');
    expect(text).toContain('Over cap by ₹96.20');
    expect(text).toContain('Near cap · ₹51.70 left');
    expect(text).toContain('left of ₹288 cap');
  });
  it('Stats category: 12-month trend and subcategory split', async () => {
    setParams({categoryId: 1, month: '2026-08'});
    const {text} = await render(<S.StatsCategoryScreen />);
    expect(text).toContain('₹1,536.20');
    expect(text).toContain('Rent');
    expect(text).toContain('Over cap by ₹96.20');
  });
  it('Stats sub: trend, by-day and by-description views', async () => {
    setParams({categoryId: 2, mode: 'month', day: '2026-08-01'});
    const r = await render(<S.StatsSubScreen />);
    expect(r.text).toContain('Week');
    expect(r.text).toContain('Year');
    expect(r.text).toContain('By description');
    expect(r.text).toContain('Rent — August');
  });
});
