import React from 'react';
import * as S from '~/screens';
import {useUi} from '~/stores/ui';
import {render, resetScreens} from '~/test-utils/screens';

jest.mock(
  '@react-navigation/native',
  () => require('~/test-utils/navMock').navMock,
);

describe('daily screens', () => {
  beforeEach(resetScreens);

  it('Daily list: totals match the design fixture, budget bar text, day groups', async () => {
    const collapsed = await render(<S.DailyScreen />);
    expect(collapsed.text).toContain('Balance · ₹738.44'); // collapsed by default
    expect(collapsed.text).not.toContain('₹3,150.00');
    useUi.setState({summaryOpen: true});
    const {text} = await render(<S.DailyScreen />);
    expect(text).toContain('August 2026');
    expect(text).toContain('₹738.44'); // net
    expect(text).toContain('₹3,150.00'); // income
    expect(text).toContain('₹2,411.56'); // expense
    expect(text).toContain('₹388.44 left of ₹2,800 budget');
    expect(text).toContain("Trader Joe's");
    expect(text).toContain('Bank → Cash'); // transfer row
  });
  it('Daily calendar view', async () => {
    useUi.setState({view: 'calendar'});
    const {text} = await render(<S.DailyScreen />);
    expect(text).toContain('Sun');
    expect(text).toContain('3k');
  });
});
