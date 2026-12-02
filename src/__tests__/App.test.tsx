import React from 'react';
import ReactTestRenderer from 'react-test-renderer';
import {ToastProvider} from '~/components/Toast';
import {RootNavigator} from '~/layout/RootNavigator';
import {ThemeProvider} from '~/layout/ThemeProvider';
import {useData} from '~/stores/data';

const texts = (tree: ReactTestRenderer.ReactTestRenderer) =>
  tree.root
    .findAll(n => (n.type as unknown) === 'Text')
    .map(n => [n.props.children].flat().join(''));

async function renderShell() {
  let tree!: ReactTestRenderer.ReactTestRenderer;
  await ReactTestRenderer.act(async () => {
    tree = ReactTestRenderer.create(
      <ThemeProvider>
        <ToastProvider>
          <RootNavigator />
        </ToastProvider>
      </ThemeProvider>,
    );
  });
  return tree;
}

describe('app shell', () => {
  beforeEach(() => {
    useData.setState({
      ready: true,
      accounts: [
        {
          id: 1,
          name: 'Cash',
          kind: 'cash',
          openingMinor: 0,
          color: '#2FA36B',
          sort: 0,
          archived: false,
          sourceUid: null,
        },
      ],
      categories: [],
      transactions: [],
      recurrences: [],
    });
  });

  it('shows the four tabs', async () => {
    const tree = await renderShell();
    const t = texts(tree);
    for (const label of ['Daily', 'Stats', 'Accounts', 'More']) {
      expect(t).toContain(label);
    }
    await ReactTestRenderer.act(async () => tree.unmount());
  });

  it('shows the Daily empty state for a month without data', async () => {
    const tree = await renderShell();
    expect(texts(tree)).toContain('Nothing here yet');
    await ReactTestRenderer.act(async () => tree.unmount());
  });
});
