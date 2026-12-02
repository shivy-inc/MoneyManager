import {loadAll, setSetting, resetAll} from '../repo';
import {setup} from '~/test-utils/db';

describe('repo: settings', () => {
  it('settings upsert and reset', async () => {
    const db = setup();
    await setSetting(db, 'theme', 'dark');
    await setSetting(db, 'theme', 'light');
    expect((await loadAll(db)).settings).toEqual({theme: 'light'});
    await resetAll(db);
    expect((await loadAll(db)).settings).toEqual({});
  });
});
