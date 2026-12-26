# Sales Rep mobile app

React Native app (Expo) for Android phones, iPhone and iPad. It talks to the `sales_rep` Frappe app on ERPNext.

## Run it

1. `npm install`
2. Copy `.env.example` to `.env` and set your ERPNext address.
3. `npm run dev:login` and sign in with a Sales Rep user. This stands in for the sign in screen until it is built.
4. `npx expo start`, then open it on a phone, emulator or simulator.

`npm run typecheck` checks the code.

## Where things are

| Folder | What it holds |
|---|---|
| `src/app` | Routes (Expo Router). One small file per screen |
| `src/features` | Each screen with its own parts and data loading |
| `src/components` | Shared parts: bottom menu, buttons, card, fields, loading, messages |
| `src/theme` | Colours, text sizes, spacing, corners |
| `src/lib` | API calls, sign-in token, number formats |

## Built so far

Customers, with the bottom menu. Buttons that lead to screens not built yet show but do nothing: the other menu
entries, add a customer, opening a customer, and new order. To connect them, set `href` in
`src/components/BottomMenu.tsx`, and pass `onOpen` / `onOrder` / `onPress` in `CustomersScreen.tsx`.

## Before a store build

Set `ios.bundleIdentifier`, `android.package` and the app icon in `app.json`.
