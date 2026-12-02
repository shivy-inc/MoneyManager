import {create} from 'zustand';
import {useShallow} from 'zustand/react/shallow';
import {
  AnyDb,
  CategoryInput,
  TxInput,
  deleteCategory as repoDeleteCategory,
  deleteTransaction as repoDeleteTransaction,
  insertTransaction,
  ALL_PARTS,
  SnapshotPart,
  loadParts,
  restoreTransaction,
  runDueRecurrences,
  saveAccount as repoSaveAccount,
  saveCategory as repoSaveCategory,
  seedDefaults as repoSeedDefaults,
  rememberUpiPayee as repoRememberUpiPayee,
  type UpiPayeeMemory,
  resetAll as repoResetAll,
  setSetting as repoSetSetting,
  updateTransaction,
  Snapshot,
} from '~/api/repo';
import {getDb, openDb} from '~/db/client';
import {setMainCurrency, todayLocal} from '~/domain';
import type {Account, Category, Transaction} from '~/db/schema';
import {AppSettings, parseSettings} from './settings';
import {pick, reuseRows, shallowEqual} from './reuse';

interface DataState extends Snapshot {
  ready: boolean;
  error: string | null;
  appSettings: AppSettings;
  /** Lookups shared by every row, rebuilt only when that table changes. */
  categoryById: Map<number, Category>;
  accountById: Map<number, Account>;
  init: () => Promise<void>;
  /** Re-read tables (all by default). Unchanged rows and arrays keep their identity. */
  reload: (parts?: SnapshotPart[]) => Promise<void>;
  /** Create due recurring transactions (app start + foreground). */
  runRecurrences: () => Promise<number>;
  saveTransaction: (id: number | null, input: TxInput) => Promise<void>;
  deleteTransaction: (id: number) => Promise<Transaction | null>;
  undoDelete: (row: Transaction) => Promise<void>;
  saveCategory: (id: number | null, input: CategoryInput) => Promise<number>;
  deleteCategory: (id: number, moveTo: number | null) => Promise<void>;
  saveAccount: (
    id: number | null,
    v: Parameters<typeof repoSaveAccount>[2],
  ) => Promise<number>;
  setSetting: (key: string, value: string | null) => Promise<void>;
  seedDefaults: () => Promise<void>;
  resetAll: () => Promise<void>;
  rememberUpiPayee: (upiId: string, memory: UpiPayeeMemory) => Promise<void>;
}

const empty: Snapshot = {
  accounts: [],
  categories: [],
  transactions: [],
  recurrences: [],
  settings: {},
  upiPayees: [],
};

export const useData = create<DataState>((set, get) => {
  const db = (): AnyDb => getDb() as unknown as AnyDb;
  const reload = async (parts: SnapshotPart[] = ALL_PARTS) => {
    const next = await loadParts(db(), parts);
    const prev = get();
    const patch: Partial<DataState> = {};
    if (next.accounts) {
      patch.accounts = reuseRows(prev.accounts, next.accounts, r => r.id);
    }
    if (next.categories) {
      patch.categories = reuseRows(prev.categories, next.categories, r => r.id);
    }
    if (next.transactions) {
      patch.transactions = reuseRows(
        prev.transactions,
        next.transactions,
        r => r.id,
      );
    }
    if (next.recurrences) {
      patch.recurrences = reuseRows(
        prev.recurrences,
        next.recurrences,
        r => r.id,
      );
    }
    if (next.upiPayees) {
      patch.upiPayees = reuseRows(prev.upiPayees, next.upiPayees, r => r.upiId);
    }
    if (next.settings && !shallowEqual(prev.settings, next.settings)) {
      patch.settings = next.settings;
      patch.appSettings = parseSettings(next.settings);
      setMainCurrency(patch.appSettings.currency);
    }
    if (patch.accounts && patch.accounts !== prev.accounts) {
      patch.accountById = new Map(patch.accounts.map(a => [a.id, a]));
    }
    if (patch.categories && patch.categories !== prev.categories) {
      patch.categoryById = new Map(patch.categories.map(c => [c.id, c]));
    }
    // Only hand zustand the slices whose identity changed.
    const changed = Object.fromEntries(
      Object.entries(patch).filter(
        ([k, v]) => v !== (prev as unknown as Record<string, unknown>)[k],
      ),
    );
    if (Object.keys(changed).length > 0) {
      set(changed);
    }
  };
  const TX: SnapshotPart[] = ['transactions', 'recurrences'];
  return {
    ...empty,
    ready: false,
    error: null,
    appSettings: parseSettings({}),
    categoryById: new Map(),
    accountById: new Map(),
    reload,
    init: async () => {
      try {
        await openDb();
        await runDueRecurrences(db(), todayLocal());
        await reload();
        set({ready: true});
      } catch (e) {
        set({error: e instanceof Error ? e.message : String(e)});
      }
    },
    runRecurrences: async () => {
      if (!get().ready) {
        return 0;
      }
      const n = await runDueRecurrences(db(), todayLocal());
      if (n > 0) {
        await reload(TX);
      }
      return n;
    },
    saveTransaction: async (id, input) => {
      if (id === null) {
        await insertTransaction(db(), input);
      } else {
        await updateTransaction(db(), id, input);
      }
      await reload(TX);
    },
    deleteTransaction: async id => {
      const row = await repoDeleteTransaction(db(), id);
      await reload(TX);
      return row;
    },
    undoDelete: async row => {
      await restoreTransaction(db(), row);
      await reload(TX);
    },
    saveCategory: async (id, input) => {
      const out = await repoSaveCategory(db(), id, input);
      await reload(['categories']);
      return out;
    },
    deleteCategory: async (id, moveTo) => {
      await repoDeleteCategory(db(), id, moveTo);
      await reload(['categories', 'transactions', 'recurrences', 'upiPayees']);
    },
    saveAccount: async (id, v) => {
      const out = await repoSaveAccount(db(), id, v);
      await reload(['accounts']);
      return out;
    },
    setSetting: async (key, value) => {
      await repoSetSetting(db(), key, value);
      await reload(['settings']);
    },
    seedDefaults: async () => {
      await repoSeedDefaults(db());
      await reload();
    },
    resetAll: async () => {
      await repoResetAll(db());
      await reload();
    },
    rememberUpiPayee: async (upiId, memory) => {
      await repoRememberUpiPayee(db(), upiId, memory);
      await reload(['upiPayees']);
    },
  };
});

/**
 * Subscribe to a few fields: `const {accounts, saveAccount} = useDataPick('accounts', 'saveAccount')`.
 * The component re-renders only when one of those fields changes, unlike a bare `useData()`.
 */
export function useDataPick<K extends keyof DataState>(
  ...keys: K[]
): Pick<DataState, K> {
  return useData(useShallow(s => pick(s, keys)));
}
