# Money Manager

A personal money manager for iOS. Built with bare React Native (TypeScript) and
SQLite. Everything stays on your device: no backend, no network calls.

## Screenshots

<p>
  <img src="docs/screenshots/daily.png" width="24%" alt="Daily transactions" />
  <img src="docs/screenshots/stats.png" width="24%" alt="Spending stats" />
  <img src="docs/screenshots/accounts.png" width="24%" alt="Accounts" />
  <img src="docs/screenshots/more.png" width="24%" alt="More" />
</p>

All data shown is made up.

## Features

- Daily transaction list and calendar view, with search
- Income, expense and transfer entries with a calculator keypad
- Stats by category with monthly caps
- Multiple accounts and sub currencies
- Repeating transactions
- Realbyte import, JSON backup and CSV export
- UPI QR scan and payment-app links

## Getting started

```sh
npm install
cd ios && pod install && cd ..
npm start          # Metro
npm run ios        # in another terminal
```

Checks: `npm run typecheck`, `npm run lint`, `npm test`.

See [AGENTS.md](AGENTS.md) for the project layout and conventions.
