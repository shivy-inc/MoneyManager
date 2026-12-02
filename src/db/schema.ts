import {sql} from 'drizzle-orm';
import {
  index,
  integer,
  sqliteTable,
  text,
  uniqueIndex,
} from 'drizzle-orm/sqlite-core';

export const ACCOUNT_KINDS = [
  'cash',
  'bank',
  'card',
  'savings',
  'other',
] as const;
export const CATEGORY_TYPES = ['expense', 'income'] as const;
export const TX_TYPES = ['expense', 'income', 'transfer'] as const;

const now = sql`(strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))`;

export const accounts = sqliteTable('accounts', {
  id: integer('id').primaryKey({autoIncrement: true}),
  name: text('name').notNull(),
  kind: text('kind', {enum: ACCOUNT_KINDS}).notNull(),
  openingMinor: integer('opening_minor').notNull().default(0),
  color: text('color'),
  sort: integer('sort').notNull().default(0),
  archived: integer('archived', {mode: 'boolean'}).notNull().default(false),
  sourceUid: text('source_uid'),
});

export const categories = sqliteTable(
  'categories',
  {
    id: integer('id').primaryKey({autoIncrement: true}),
    name: text('name').notNull(),
    type: text('type', {enum: CATEGORY_TYPES}).notNull(),
    parentId: integer('parent_id'),
    icon: text('icon'),
    color: text('color'),
    monthlyCapMinor: integer('monthly_cap_minor'),
    sort: integer('sort').notNull().default(0),
    sourceUid: text('source_uid'),
  },
  t => [index('categories_parent_idx').on(t.parentId)],
);

export const recurrences = sqliteTable('recurrences', {
  id: integer('id').primaryKey({autoIncrement: true}),
  type: text('type', {enum: TX_TYPES}).notNull(),
  amountMinor: integer('amount_minor').notNull(),
  description: text('description'),
  categoryId: integer('category_id').references(() => categories.id),
  accountId: integer('account_id')
    .notNull()
    .references(() => accounts.id),
  toAccountId: integer('to_account_id').references(() => accounts.id),
  every: integer('every').notNull().default(1),
  nextDate: text('next_date').notNull(),
  endDate: text('end_date'),
  sourceUid: text('source_uid'),
});

export const transactions = sqliteTable(
  'transactions',
  {
    id: integer('id').primaryKey({autoIncrement: true}),
    type: text('type', {enum: TX_TYPES}).notNull(),
    /** Always in the main currency (what totals, balances and stats add up). */
    amountMinor: integer('amount_minor').notNull(),
    /** Set when entered in a sub currency: its code and the amount as typed. */
    currency: text('currency'),
    foreignAmountMinor: integer('foreign_amount_minor'),
    description: text('description'),
    note: text('note'),
    categoryId: integer('category_id').references(() => categories.id),
    accountId: integer('account_id')
      .notNull()
      .references(() => accounts.id),
    toAccountId: integer('to_account_id').references(() => accounts.id),
    occurredAt: text('occurred_at').notNull(),
    day: text('day').notNull(),
    recurrenceId: integer('recurrence_id').references(() => recurrences.id),
    sourceUid: text('source_uid'),
    createdAt: text('created_at').notNull().default(now),
    updatedAt: text('updated_at').notNull().default(now),
  },
  t => [
    index('transactions_day_idx').on(t.day),
    index('transactions_category_day_idx').on(t.categoryId, t.day),
    index('transactions_account_idx').on(t.accountId),
    uniqueIndex('transactions_source_uid_unique').on(t.sourceUid),
  ],
);

export const SETTING_KEYS = [
  'currency',
  'monthStartDay',
  'weekStartDay',
  'autocomplete',
  'theme',
  'monthlyBudgetMinor',
  'reminderTime',
  'passcodeEnabled',
  'paymentApps',
  'defaultPaymentApp',
  'subCurrencies',
] as const;
export type SettingKey = (typeof SETTING_KEYS)[number];

export const settings = sqliteTable('settings', {
  key: text('key').primaryKey(),
  value: text('value').notNull(),
});

/** Remembers the category last used for a scanned UPI ID (lower-cased). */
export const upiPayees = sqliteTable('upi_payees', {
  upiId: text('upi_id').primaryKey(),
  name: text('name'),
  categoryId: integer('category_id').references(() => categories.id),
  description: text('description'),
  note: text('note'),
  updatedAt: text('updated_at')
    .notNull()
    .default(sql`(strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))`),
});

export type Account = typeof accounts.$inferSelect;
export type Category = typeof categories.$inferSelect;
export type Transaction = typeof transactions.$inferSelect;
export type NewTransaction = typeof transactions.$inferInsert;
export type Recurrence = typeof recurrences.$inferSelect;
export type UpiPayeeRow = typeof upiPayees.$inferSelect;
