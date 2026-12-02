# Money Manager — build plan

## Goal
Build a personal, local-first iPhone money manager app from the design in `design/`, and import the owner's 4 years of history from the Realbyte "Money Manager" iOS app (SQLite at `~/Downloads/money-manager/money.sqlite`).

There is no app code yet. This file plus `design/` are the full brief.

---

## 1. Inputs

### 1.1 Design (`design/project/`)
These were downloaded from the claude.ai Design canvas https://claude.ai/artifact/Xu3B5KtxERmFEA2UXVAkmt (version 1796122766-df69).

| File | Artboard (states drawn, each in light + dark) |
|---|---|
| `Main.dc.html` | 01 Daily: default, searching, empty month |
| `Calendar.dc.html` | 02 Calendar: month grid, tapped day → bottom sheet |
| `Stats.dc.html` | 03 Stats: Expense tab, Income tab (donut, insight, category rows with cap status) |
| `StatsCategory.dc.html` | 03b Category monthly trend: 12-month bars, cap line, subcategory split, transactions |
| `Accounts.dc.html` | 04 Accounts: net worth + line chart, account list |
| `More.dc.html` | 05 More: root list, Transaction settings, Backup |
| `TxEdit.dc.html` | 06 Transaction edit: new with repeat on, edit with delete, category picker sheet |
| `AllTransactions.dc.html` | 07 All transactions: cross-month list with category filter chips |
| `Categories.dc.html` | 08 Categories: expense + income, parent/sub tree, caps |
| `CategoryEdit.dc.html` | 09 Category edit: name/type/parent/colour/icon/cap; delete confirm with "move N transactions to" |
| `ImportExport.dc.html` | 10 Import & export: idle, preview (Merge / Replace all), undo toast |
| `Components.dc.html` | Component sheet + **colour tokens table (source for `tokens.ts`)** |
| `canvas.json` | Canvas index: artboard titles and order |

**How to read a `.dc.html` file:** the markup is HTML with `{{hole}}` placeholders, `<sc-for>` loops and `<sc-if>` conditions. The `<script type="text/x-dc">` block at the bottom holds the real values: the `T` object is the light/dark palette (later `Object.assign` lines override it with the final **coral** values), `I` holds the icon SVG paths (24×24, stroke), and `renderVals()` holds the sample data. The files don't render on their own (their `support.js` runtime isn't included). Read them as specs. The format is described in `design/artifact-type/reference/format.md`. Phone frame: 393×852; status bar 59pt; tab bar 49 + 34 safe area.

**Visual system:** Work Sans 400–700, tabular figures. Accent coral `#EE6352` (token name kept as `teal`), deep coral `tealD #D04533`, text-safe coral `tealText #B83A2A`, `primary #D04533`. Income = blue `#3A72D4`. Over-cap = crimson `red #D6304F` / `redText #B0213F`. Near-cap text = `amberText #8F5A00`. Card radius 14, one soft shadow, controls 44px minimum. Category tints = colour + `1F` alpha (light) / `2E` (dark). Use the full light/dark table in `Components.dc.html`.

**Design sample data is in USD and fictional.** The real app is INR (see 1.2). The numbers in the artboards agree with each other (Aug 2026: expense $2,411.56, income $3,150, net $738.44, 86% of $2,800), which makes them a good test fixture.

**Known design gaps. Fix these in code, don't copy them:**
1. All Transactions and Transaction Edit still have old teal in `<helmet>` (`a{color:#00847A}`, grey-green placeholders). Use coral tokens everywhere.
2. Income categories are coral on Daily/Calendar/Categories but blue on Stats. Use blue for all income.
3. Import & export and All transactions have no way in. Add an "Import & export" row to More (and drop the overlapping export rows from Backup). Add "See all" on Daily → All transactions.
4. More has separate "Income categories" / "Expense categories" rows, but the Categories screen shows both. Use one "Categories" row.
5. Daily skips days in the sample. Real lists show every day.
6. The build hash `git 7f3c2a9` in More shows only in dev builds.
7. **No Transfer type in the design.** The real data has transfers (see 1.2). Add "Transfer" as a third segment in Transaction edit (from-account → to-account, no category). In lists use a neutral icon with a grey amount, and leave transfers out of income/expense totals and Stats.
8. The overall monthly budget ($2,800 in the design) doesn't exist in the source data. Make it an optional setting, empty after import.

### 1.2 Source data (`~/Downloads/money-manager/`)
- `money.sqlite`: **the file to import.** Realbyte Money Manager iOS Core Data store, newest copy (2026-08-31). **Always open it read-only** (`file:money.sqlite?mode=ro`) or work on a copy. It is the owner's private financial data: never commit it or put it in the repo.
- `InternalData/*.mmbak`: older SQLite snapshot with the same schema (2026-08-11). Import should accept this extension too.
- `*.xlsx`: partial exports (columns: Period, Accounts, Category, Subcategory, Note, INR, Income/Expense, Description, Amount, Currency). Useful only for spot-checks.
- `adlog/`, `log/`, `backup/`, `MoneyManager/`, `InfoPlist.strings`: ad logs or empty. Ignore them.

**Verified schema mapping** (count only rows with `ZISDEL = 0`):

| Source table | Live rows | Maps to |
|---|---|---|
| `ZCURRENCY` | 1: INR, ₹, 2 decimals, main | App currency **INR**, `Intl.NumberFormat('en-IN')` → `₹1,29,800.00` |
| `ZASSET` | 3: `ZUID` 1 "Cash", 2 "Bank Accounts", 3 "Credit Cards" (`ZCARD_DAYFIN`/`ZCARD_DAYPAY` = 1) | `accounts`. Kind from `ZGROUPUID` → `ZASSETGROUP` (11 Cash, 1 Accounts, 2 Card). `ZLEFTMONEY` = 0 → opening balance 0. Order `ZORDER` |
| `ZCATEGORY` | income: 6 top-level; expense: 30 top-level + 72 subcategories | `categories`. `ZDOTYPE` 0 = income, 1 = expense. `ZSTATUS` 2 = subcategory, parent = `ZPUID` (matches parent `ZUID`). Order `ZORDER`. No icon or colour in the source, so assign defaults (colour per top-level group; subcategories inherit) |
| `ZINOUTCOME` | 98 income (`ZDO_TYPE` 0), 3,410 expense (1), 13 transfer pairs (3 = out, 4 = in). Range 2022-10-10 → 2026-08-31 | `transactions`. Amount `ZAMOUNT` (always positive; equals `ZAMOUNTACCOUNT`). **Date: `ZDATE` is Core Data seconds; unix = `ZDATE + 978307200`, local zone Asia/Kolkata. `ZTXDATESTR` = local day `YYYY-MM-DD`.** Description = `ZCONTENT` (set on 2,404 rows), note = `ZMEMO` (13 rows). Category = `ZCATEGORYUID` → `ZCATEGORY.ZUID` (all 3,508 resolve: 2,521 to a subcategory, 987 to a top-level one). Account = `ZASSETUID` → `ZASSET.ZUID`. **Transfers:** two rows share `ZTXUIDTRANS`; type 3 has `ZASSETUID` = from and `ZTOASSETUID` = to. Collapse each pair into one transfer row. 3 transfer rows carry a fee link `ZTXUIDFEE`, but it points to rows that don't exist, so ignore it. Keep `ZUID` as `sourceUid` |
| `ZREPEATTRANSACTION` | 5 live (1 income, 4 expense; `ZREPEATTYPE` 1 = monthly) | `recurrences`. `ZNEXTDATE`/`ZENDDATE` are **ms since 1970** (0 = no end). Amount `ZAMOUNTSUB`. Account `ZASSETUID`, category `ZCATEGORYUID`, description `ZPAYEE` or `ZMEMO` |
| `ZBUDGET` + `ZBUDGETAMOUNT` | 5 monthly category budgets | `categories.monthlyCapMinor`. Join `ZBUDGET.ZTARGETUID` (a category `ZUID`) with `ZBUDGETAMOUNT.ZBUDGETUID` = `<ZTARGETUID>_1_0_0_6` → `ZAMOUNT` |
| `ZETC` | key/values | `week_start_day`=1 (Sunday), `use_auto_complete`=1, `carry_over`=0 → `settings` (month start day = 1) |
| `ZTAG`, `ZTXTAG`, `ZPHOTO`, `ZMEMO`, SMS/code tables | 2 tags, never linked; the rest empty | Skip |

Quick check queries (run read-only):
```sql
select ZDO_TYPE, count(*), sum(ZAMOUNT) from ZINOUTCOME where ZISDEL=0 group by 1;
select substr(ZTXDATESTR,1,7) m, ZDO_TYPE, round(sum(ZAMOUNT),2) from ZINOUTCOME where ZISDEL=0 group by 1,2;
```

---

## 2. Tech decisions
- **Bare React Native CLI. No Expo.** Create with `npx @react-native-community/cli init MoneyManager --template react-native-template-typescript` (or the current default TS template). Strict TypeScript. Build iOS first and keep Android building.
- Navigation: React Navigation. Bottom tabs (Daily, Stats, Accounts, More) plus native stacks; Transaction edit opens as a modal.
- DB: `@op-sqlite/op-sqlite` + Drizzle ORM (`drizzle-orm/op-sqlite`) with migrations. Local only: no server, no account.
- UI state: Zustand (selected month, filters, Daily/Calendar toggle). Data access through Drizzle queries wrapped in hooks that re-run after writes.
- Charts: `react-native-svg`, hand-drawn (donut, bars, line). The design's maths in `Stats.dc.html` / `Accounts.dc.html` can be ported directly.
- Files: `@react-native-documents/picker` (pick `.sqlite`/`.mmbak`/`.json`/`.csv`), `react-native-fs`, `react-native-share` (exports).
- Fonts: Work Sans `.ttf` bundled via `react-native.config.js` assets. Icons: the design's SVG paths in an `Icon` component.
- Money: integer minor units (paise) in `amountMinor`; currency stored in settings (INR).
- Tests: Jest + React Native Testing Library. Node-side import tests use `better-sqlite3`.

## 3. Project layout
```
src/
  theme/tokens.ts          light/dark tokens from Components.dc.html (names as in design: teal, tealD, tealSoft, tealText, blue, red, redText, amberText, primary, onPrimary, ink, ink2, ink3, line, line2, surface, surface2, bg, scrim…)
  theme/ThemeProvider.tsx  system/light/dark
  ui/                      Button, TextField, AmountField, SelectField, BottomSheet, Chip, Segmented, Switch, Stepper,
                           Card, SectionHeader, TxRow, DayHeader, MonthSwitcher, MonthCell, Donut, BudgetBar,
                           TrendBars, LineChart, Toast, EmptyState, FAB, Icon
  db/schema.ts, db/client.ts, db/migrations/
  domain/                  money.ts (format en-IN), periods.ts, recurrence.ts, stats.ts, balances.ts, search.ts
  import/realbyte/         read.ts, map.ts, validate.ts, types.ts   (pure TS, shared by app + Node script)
  import/json.ts, export/  own JSON backup + CSV
  screens/                 Daily, Calendar, Stats, StatsCategory, Accounts, More, TransactionSettings, Backup,
                           TxEdit, AllTransactions, Categories, CategoryEdit, ImportExport
  navigation/
scripts/import-realbyte.ts Node: source sqlite → seed DB for simulator/dev
```

## 4. Data model (`src/db/schema.ts`)
- `accounts`: id, name, kind (`cash|bank|card|savings|other`), openingMinor, color, sort, archived, sourceUid
- `categories`: id, name, type (`expense|income`), parentId, icon, color, monthlyCapMinor, sort, sourceUid
- `transactions`: id, type (`expense|income|transfer`), amountMinor, description, note, categoryId (null for transfer), accountId, toAccountId (transfer only), occurredAt (ISO with offset), day (`YYYY-MM-DD`), recurrenceId, sourceUid (unique), createdAt, updatedAt
- `recurrences`: id, type, amountMinor, description, categoryId, accountId, toAccountId, every (months), nextDate, endDate, sourceUid
- `settings`: key/value: currency, monthStartDay, weekStartDay, autocomplete, theme, monthlyBudgetMinor, reminderTime, passcodeEnabled
- Indexes: `transactions(day)`, `(categoryId, day)`, `(accountId)`, unique `(sourceUid)`.

Rules: account balance = opening + income − expense − transfers out + transfers in. Stats roll subcategories up to their parent. Cap status: under (< 85%), near (≥ 85%), over (> 100%).

## 5. Phases
Finish each phase with tests passing and a working build before starting the next.

**Phase 0: Setup.** RN CLI app, TS strict, ESLint/Prettier, Jest; op-sqlite + Drizzle + first migration; `tokens.ts`; fonts; ThemeProvider; tab shell with empty screens; `.gitignore` covering `*.sqlite`, `*.mmbak`, `seed/`.

**Phase 1: Realbyte import (core logic, no UI).**
- `read.ts`: SELECTs from section 1.2, `ZISDEL=0` only.
- `map.ts`: source → app rows (dates, paise, transfer pairing, budgets → caps, settings, default colours/icons).
- `validate.ts`: unresolved refs, unpaired transfer legs, counts → preview summary.
- `scripts/import-realbyte.ts <path>`: builds a seed DB the simulator loads in dev.
- Re-import is idempotent via `sourceUid`.

**Phase 2: Core loop.** TxEdit (Expense/Income/Transfer, amount, description with autocomplete, category sheet, account, date, note, delete). Daily (month switcher, summary card, budget bar if set, day groups, search, category chips, empty state, FAB, "See all"). Categories + CategoryEdit (delete asks where to move transactions). Accounts (balances, net worth).

**Phase 3: Insight.** Stats (donut, insight line, rows with cap status). StatsCategory (12 months, cap line, tap a bar to change month, subcategory split, transactions). Calendar (6×7 grid honouring week start, daily +/− totals, day sheet, "Add on <date>"). Net-worth line on Accounts.

**Phase 4: Automation & settings.** Repeats: create due transactions on app start and on foreground, then advance `nextDate`. Transaction settings (month start day, week start day, autocomplete). All transactions. Theme, daily reminder (local notification), passcode (Face ID / device passcode).

**Phase 5: Data screens.** Import & export UI: choose file (Realbyte `.sqlite`/`.mmbak` or own `.json`) → preview counts (new vs duplicate) → Merge or Replace all → Undo toast. Duplicates match on `sourceUid` first, then day + amount + description. Export JSON (full) and CSV (transactions) via the share sheet. Reset all data.

## 6. Verification
- **Import tests** (Node, on a temp copy of `money.sqlite`):
  - 3 accounts, 36 top-level + 72 sub categories, 98 income + 3,410 expense + 13 transfers, 5 recurrences, 5 caps.
  - For every month, app income/expense totals = source `sum(ZAMOUNT)` grouped by `substr(ZTXDATESTR,1,7)` and `ZDO_TYPE`.
  - Every transaction's `day` = source `ZTXDATESTR`.
  - Importing twice adds 0 rows.
- **Unit tests:** en-IN money formatting, periods (week start Sunday, month start day), recurrence stepping, stats roll-up and cap status, balances with transfers.
- **Fixture test:** feed the design's August 2026 sample (from `Main.dc.html` / `Calendar.dc.html` / `Stats.dc.html`) into `stats.ts` and expect expense 2,411.56, income 3,150.00, net 738.44.
- **Manual:** `npx react-native run-ios` with the seed DB. Compare each screen against its artboard in light and dark. Spot-check July 2026 totals against `~/Downloads/money-manager/2026-07-01 ~ 07-31.xlsx`.
