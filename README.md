# Sales Rep mobile app

React Native app (Expo) for Android phones, iPhone and iPad. It talks to the `sales_rep` Frappe app on ERPNext.

## Run it

1. `npm install`
2. Copy `.env.example` to `.env` and set your ERPNext address.
3. `npm run dev:login` and sign in with a Sales Rep user. This stands in for the sign in screen until it is built.
4. Open it on a phone on the same Wi-Fi as your computer. Saving code updates the phone straight away.
   - **Test app (Android):** install the APK once (see below), run `npx expo start`, and scan the QR code.
   - **Expo Go (Android or iPhone):** install Expo Go from the store, run `npx expo start --go`, and scan the QR code.
     Expo Go must support the Expo SDK in `package.json`.

If the phone cannot reach the computer, add `--tunnel` to the command.

## Android test app

GitHub builds it: **Actions > Android test app > latest run > Artifacts > sales-rep-test.apk**. It rebuilds by itself
when `app.json` or the installed packages change; that is the only time you need to install it again. It holds no
server address or password: it loads the app from your computer. It is for testing, not for reps or the Play Store.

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

Confirm the app ID (`com.rarasolutions.salesrep` for now) and set the app icon in `app.json`. The ID cannot change once
the app is in a store.
