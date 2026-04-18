# Spendly — Expense Tracker

**Student:** Adel Tammam | **ID:** #000415456 | **Team:** Team Solo

A personal expense tracking Android app built with React Native + Expo.

---

## Prerequisites

- [Node.js](https://nodejs.org/) v18 or later
- [Expo CLI](https://docs.expo.dev/get-started/installation/)
- [Android Studio](https://developer.android.com/studio) with an Android emulator **or** a physical Android device with [Expo Go](https://expo.dev/go) installed

---

## Setup & Run

```bash
# 1. Install dependencies
npm install

# 2a. Start in Expo Go (easiest — scan QR with the Expo Go app)
npx expo start

# 2b. Run directly on Android emulator / connected device
npx expo run:android
```

---

## Project Structure

```
spendly/
├── App.js                          # Root entry point
├── app.json                        # Expo + Android config
├── babel.config.js
├── package.json
└── src/
    ├── constants/
    │   ├── theme.js                # Colours, spacing, radius tokens
    │   └── categories.js          # Category definitions & colour map
    ├── data/
    │   └── AppContext.js           # Global state (useReducer + AsyncStorage)
    ├── navigation/
    │   └── AppNavigator.js         # React Navigation bottom tab setup
    ├── components/
    │   ├── BalanceCard.js          # Balance summary card (LinearGradient)
    │   ├── TransactionItem.js      # Single transaction row
    │   ├── BudgetCard.js           # Budget goal progress card
    │   ├── AddTransactionModal.js  # Slide-up add transaction sheet
    │   └── AddBudgetModal.js       # Slide-up add budget goal sheet
    ├── screens/
    │   ├── HomeScreen.js           # Dashboard
    │   ├── TransactionsScreen.js   # Full transaction list + filters
    │   ├── ChartsScreen.js         # Donut + bar charts (react-native-svg)
    │   └── BudgetScreen.js         # Monthly budget goals
    └── utils/
        └── format.js               # Currency + date formatters
```

---

## Key Dependencies

| Package | Purpose |
|---|---|
| `expo ~52` | Managed workflow, build tooling |
| `react-navigation/bottom-tabs` | Tab navigation (ADR-002) |
| `react-native-svg` | Native SVG for donut + bar charts |
| `expo-linear-gradient` | Gradient balance card |
| `expo-haptics` | Haptic feedback on add/delete |
| `@react-native-async-storage/async-storage` | Persistent local storage (ADR-004) |
| `react-native-safe-area-context` | Android safe area / gesture nav support |

---

## Android Studio Notes

1. Open Android Studio → **Virtual Device Manager** → create a Pixel 6 device (API 34+)
2. Start the emulator
3. Run `npx expo run:android` — Expo will auto-detect the running emulator
4. For a release APK: `npx expo build:android` (requires Expo account) or use EAS Build

---

## Phase Roadmap

| Phase | Status |
|---|---|
| Phase 1 — Project Planning | ✅ Complete |
| Phase 2 — App Architecture | ✅ Complete |
| Phase 3 — UI Mock-Up | ✅ Complete |
| Phase 4 — Building the App | 🔄 This submission |
| Phase 5 — Reflection | ⏳ Upcoming |
