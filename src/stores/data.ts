import {create} from 'zustand';
import {
  AnyDb,
  CategoryInput,
  TxInput,
  deleteCategory as repoDeleteCategory,
  deleteTransaction as repoDeleteTransaction,
  insertTransaction,
  loadAll,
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
import type {Transaction} from '~/db/schema';
import {AppSettings, parseSettings} from './settings';

interface DataState extends Snapshot {
  ready: boolean;
  error: string | null;
  appSettings: AppSettings;
  /** Bump to make hooks re-run after writes outside the store. */
  version: number;
  init: () => Promise<void>;
  reload: () => Promise<void>;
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
  const reload = async () => {
    const snap = await loadAll(db());
    const appSettings = parseSettings(snap.settings);
    setMainCurrency(appSettings.currency);
    set(s => ({
      ...snap,
      appSettings,
      version: s.version + 1,
    }));
  };
  return {
    ...empty,
    ready: false,
    error: null,
    appSettings: parseSettings({}),
    version: 0,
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
        await reload();
      }
      return n;
    },
    saveTransaction: async (id, input) => {
      if (id === null) {
        await insertTransaction(db(), input);
      } else {
        await updateTransaction(db(), id, input);
      }
      await reload();
    },
    deleteTransaction: async id => {
      const row = await repoDeleteTransaction(db(), id);
      await reload();
      return row;
    },
    undoDelete: async row => {
      await restoreTransaction(db(), row);
      await reload();
    },
    saveCategory: async (id, input) => {
      const out = await repoSaveCategory(db(), id, input);
      await reload();
      return out;
    },
    deleteCategory: async (id, moveTo) => {
      await repoDeleteCategory(db(), id, moveTo);
      await reload();
    },
    saveAccount: async (id, v) => {
      const out = await repoSaveAccount(db(), id, v);
      await reload();
      return out;
    },
    setSetting: async (key, value) => {
      await repoSetSetting(db(), key, value);
      await reload();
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
      await reload();
    },
  };
});
