# Money Manager — guide for coding agents

Personal money manager for iOS. Bare React Native CLI + TypeScript (no Expo).
Local-only: SQLite on device, no backend, no network calls.

Keep changes **small and local**. Each file has one job; if a file you touch
grows past ~250 lines, split it the way the existing folders do (see "Where
things go"). Prefer adding a new small file over growing a big one.

## Hard rules

- **Never touch the real data.** `~/Downloads/money-manager/money.sqlite` is the
  owner's Realbyte backup: read-only, or work on a temp copy. Never copy it,
  or any `*.sqlite`, `*.db`, `*.mmbak`, `seed/` or backup file, into the repo.
- **No Expo packages.** Ask before adding any dependency.
- **No new network calls** (e.g. no currency-rate APIs) without asking.
- **Money is integer minor units** (paise): `amountMinor: number`. Never store
  floats. `transactions.amount_minor` is always in the main currency; entries
  typed in a sub currency also keep `currency` + `foreign_amount_minor`.
- **Don't commit** unless the owner asks for it.

## Commands

```sh
npx prettier --write src     # format (comet style; run before checks)
npm run typecheck            # tsc --noEmit
npm run lint                 # eslint (unused imports are errors)
npm test                     # jest; all must pass
npm run db:generate          # after editing src/db/schema.ts (see Migrations)
```

Run all four checks before you report back. Installing dependencies:
`npm install --prefer-online --cache /tmp/mm-npm-cache`. Pods: plain
`pod install` in `ios/` (not `bundle exec`).

Realbyte import check (must stay at 3 accounts / 108 categories / 3,521
transactions / 5 repeats, and 0 added on a second run):

```sh
node scripts/run.js scripts/import-realbyte.ts ~/Downloads/money-manager/money.sqlite /tmp/mm-check/app.sqlite
```

## Where things go

Import with the `~/` alias (`~/domain`, `~/api/repo`, …), which maps to `src/`.

| Folder | What lives there | Rule of thumb |
|---|---|---|
| `src/domain/` | Pure logic: money formatting, periods, recurrence, stats, trend, search, calculator, currency. One file per topic, re-exported by `domain/index.ts`. | No React, no DB, no RN imports. Unit-test everything here. |
| `src/db/` | Drizzle schema (`schema.ts`), op-sqlite client, migrations. | Only schema and connection code. |
| `src/api/repo/` | Database reads and writes, **one file per table** (`transactions.ts`, `categories.ts`, `accounts.ts`, `recurrences.ts`, `settings.ts`, `payees.ts`, `snapshot.ts`, `seed.ts`). `index.ts` re-exports all of them. | Functions take `db: AnyDb` first, so tests can pass an in-memory DB. |
| `src/api/*.ts` | App services: `importer.ts` (pick, preview, merge), `backups.ts`. | |
| `src/import/`, `src/export/` | Realbyte importer, JSON backup format, CSV export. | |
| `src/stores/` | Zustand stores: `data.ts` (the DB snapshot + actions that write and reload), `settings.ts` (`AppSettings`, parsing), `ui.ts`, `hooks.ts` (derived data hooks such as `useMonthTransactions`, `useTrend`). | Screens read data via stores, never via the DB directly. |
| `src/components/` | Shared UI used by **2+ screens**: `Text`, `Button`, `Card`, `TextField`, `BottomSheet`, `PickerField`, `MonthStepper`, `TxTypeTabs`, `FormHeader`, `FormFooter`, `AmountField`, `AmountPad`, `Pickers/` (category, account and date sheets), charts, etc. | A component with several files gets a folder with an `index.ts`. |
| `src/screens/<name>/` | `index.tsx` = the screen (layout). Parts used only by that screen sit next to it: sub-components (`RateSheet.tsx`), the form hook (`useTxForm.ts`), pure helpers (`logic.ts`). | A screen never imports from another screen's folder. If two screens need it, move it to `components/` (UI), `stores/hooks.ts` (data hook) or `domain/` (logic). |
| `src/layout/` | Navigation (`RootNavigator.tsx`), theme, lock gate, `useNav`. | |
| `src/constants/` | Static data: design tokens (`tokens.ts`), icon paths, category styles, account groups, rank colours. | |
| `src/types/navigation-stacks/` | Route param types. | |
| `src/utils/` | Platform glue: `upi.ts` (UPI links and apps), `device.ts` (native module calls). | |
| `src/test-utils/` | Test helpers: `db.ts` (in-memory DB `setup()`), `domain.ts` (`tx()` builder), `screens.tsx` + `navMock.ts` (fixture + `render()` for screen tests). | Not shipped; only imported by tests. |

Tests live in `__tests__/` beside the code: `src/domain/__tests__/<topic>.test.ts`,
`src/api/__tests__/<table>.test.ts`, `src/__tests__/screens/<area>.test.tsx`.
Add a test to the matching file, or create a new small one; don't build one
big test file.

## Recipes

**New screen**
1. `src/screens/<kebab-name>/index.tsx` exporting `<Name>Screen`.
2. Export it from `src/screens/index.tsx`.
3. Add the route and params in `src/types/navigation-stacks/root.ts`.
4. Register it in `src/layout/RootNavigator.tsx` (and add a More row in
   `src/screens/more/index.tsx` if it's a setting).
5. Add a render test in `src/__tests__/screens/<area>.test.tsx`.

**New setting**
1. Add the key to `SETTING_KEYS` in `src/db/schema.ts`.
2. Add the field and its default and parsing to `AppSettings` / `parseSettings`
   in `src/stores/settings.ts`.
3. Write it with `useData().setSetting(key, value)` (a string; JSON for lists).

**Schema change / migration**
1. Edit `src/db/schema.ts`.
2. `npm run db:generate`. This creates `src/db/migrations/NNNN_*.sql` and
   rebundles `migrations.ts`. Never edit old migrations.
3. Update `src/api/repo/*`, the JSON backup (`src/import/json.ts`), the
   Realbyte mapping if relevant, and `resetAll` / `loadAll` in
   `src/api/repo/snapshot.ts`.
4. Add a repo test.

**New pure logic**: a function in the right `src/domain/<topic>.ts` (or a new
topic file exported from `domain/index.ts`) plus a test in
`src/domain/__tests__/<topic>.test.ts`.

## Performance rules

- Read stores with `useDataPick('accounts', 'saveAccount')` / `useUiPick(...)`,
  never a bare `useData()` (that re-renders on every store change). A single
  field can use `useData(s => s.field)`.
- After a write, reload only the tables it touched: `reload(['accounts'])`.
  `reload` keeps unchanged rows and arrays as the same objects, so memoised
  rows and `useMemo`s skip work. Don't copy or reshape store arrays in place.
- Look rows up with `useCategoryMap()` / `useAccountMap()` (built once per
  reload), not `categories.find(...)` inside list rows.
- `TxRow` and `DayHeader` are memoised: pass a stable `onPress(tx)` from
  `useCallback`, not an inline closure. List keys must not include the index.

## UI conventions

- Use the theme: `const t = useTheme()` → `t.colors.*`, `t.radii.*`. No hex
  colours in screens. Text goes through `<Text variant=… color=…>`.
- Reuse the app's own components (`Card`, `IconTile`, `PickerField`, the
  `Pickers/` sheets, `FormFooter`) rather than copying styles from screenshots.
- Add actions sit as **+ in the header** (`HeaderAddButton`).
- Scroll views: `alwaysBounceVertical={false}`. Forms with inputs:
  `automaticallyAdjustKeyboardInsets` (bottom sheets already handle the keyboard).
- Amounts: no +/- sign. Colour shows direction: income `blue`, expense
  `redText`, transfer `ink3`. Format with `formatMoney()`.
- Amount entry uses `AmountField` + `AmountPad` (calculator keypad), not a
  TextInput.
- Every pressable needs `accessibilityRole` and a label; touch targets ≥ 44pt.

## Building to the phone (Debug, needs Metro running)

```sh
cd ios && xcodebuild -workspace MoneyManager.xcworkspace -scheme MoneyManager \
  -configuration Debug -destination 'id=00008140-00187841346B001C' \
  -derivedDataPath build-device -allowProvisioningUpdates \
  DEVELOPMENT_TEAM=MCRN67YGT4 CODE_SIGN_STYLE=Automatic
xcrun devicectl device install app --device D1810932-B473-5C0E-AD51-A71676023A3E \
  build-device/Build/Products/Debug-iphoneos/MoneyManager.app
```

The phone must be unlocked. The install often fails with "device
disconnected"; retry it.

The product brief is `plan.md` (kept out of git). Design specs are in
`design/project/*.dc.html`. Where they disagree, `plan.md` wins.
