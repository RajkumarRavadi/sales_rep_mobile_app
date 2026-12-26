# Sales Rep mobile app

React Native app (Expo) for Android phones, iPhone and iPad. It talks to the `sales_rep` Frappe app on ERPNext.

## Run it

1. `npm install`
2. Copy `.env.example` to `.env` and set your ERPNext address.
3. Open it on a phone on the same Wi-Fi as your computer. Saving code updates the phone straight away.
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
| `src/components` | Shared parts: bottom menu, buttons, card, fields, loading, messages, tiles and sections (`Blocks`), tabs, progress bar |
| `src/theme` | Colours, text sizes, spacing, corners |
| `src/lib` | API calls, sign-in session, number and date formats |

## Built so far

- **Sign in** (`src/features/auth`): opening screen, then username / email / mobile, then password, with
  Show / Hide and Forgot password (ERPNext emails a reset link; the site must have outgoing email set up).
  There is no company step: the server uses the user's default company. Each install sends its own device ID, so
  a rep can be signed in on up to five phones. The token is kept in the phone's secure storage; if the server
  rejects it, the app goes back to sign in by itself.
- **Home** (`src/features/home`): the first screen after sign in, with four tabs that each load their own API:
  Overview (sold vs target with the plan line, visits, orders, to collect, new customers, next visit,
  "worth doing today"), Targets (still to sell, per item group), Selling (this month vs the same days last month,
  tap a group to filter items) and My work (visits per day, conversion, receivables, days worked). The bell
  opens Alerts; the round initials button shows who is signed in and signs out (until Profile exists).
- **More** (`src/features/more`): All tools menu and Alerts. Tools without a screen yet show greyed out.
- **Results** (`src/features/results`): Past targets, Reports (by month, customer, item group; Send report
  emails it), Incentives and Leaderboard.
- **Items** (`src/features/items`): the Items tab with Top, Overstock, Low, Soon and All lists (each its own API,
  loading more as you scroll) and search by name, code or barcode; Categories; a per-category list with sort
  (name, price, stock, newest) and filters (in stock, with an offer); and the item detail page (price and offer,
  every price list and unit, stock per warehouse, incoming stock, offers, details, similar items).
- **Customers** (`src/features/customers`), with the bottom menu. Tap a customer to open it.
- **Customer detail** (`src/features/customer`): About (credit, overdue, contact with call and WhatsApp,
  address with directions, best time to visit, GSTIN, price list, payment terms, sales team), Insights
  (monthly sales chart for 5 or 10 months, order gap, next order, average order, payment habit, top items,
  suggestions) and Transactions (orders or invoices, page by page as you scroll).

Buttons that lead to screens not built yet show but do nothing: Route and New order in the menu, Orders /
Tasks / Offers on Home, most tools in More, add a customer, and new order. To connect them, set `href` in `src/components/BottomMenu.tsx`, and pass `onOrder` / `onPress` in
`CustomersScreen.tsx`.

## Before a store build

Confirm the app ID (`com.rarasolutions.salesrep` for now) and set the app icon in `app.json`. The ID cannot change once
the app is in a store.
