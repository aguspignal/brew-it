This is an Expo/React Native mobile application. Prioritize mobile-first patterns, performance, and cross-platform compatibility.

## Expo has changed — do not trust your training data

Expo ships breaking changes every SDK release. APIs you remember are likely renamed, moved, or removed. Before writing any code that touches an Expo, EAS, or React Native API:

1. Read the major version of the `expo` package in `package.json`.
2. Fetch the matching versioned docs: `https://docs.expo.dev/versions/v<major>.0.0/`
3. For anything else, fetch https://docs.expo.dev/llms.txt — an index of all Expo docs with corrections to common LLM misconceptions. Follow its links to the specific page you need; never answer from memory.

## Commands

Use `bunx` instead of `npx` if the project uses bun (`bun.lock` present).

```bash
npx expo install <package>  # ALWAYS use instead of npm/yarn/pnpm/bun add — resolves SDK-compatible versions
npx expo start              # start the dev server
npx expo lint               # lint
npx tsc --noEmit            # typecheck
npx expo-doctor             # diagnose dependency and config issues
npx expo install --fix      # fix incompatible package versions
```

Run lint and typecheck before declaring any task done.

## Navigation & Routing

- Use **Expo Router** for all navigation. Routes live in `src/app/` — every file there is a screen, `_layout.tsx` files define navigators. Keep non-route code (components, hooks, utils) outside `src/app/`.
- Import `Link`, `router`, and `useLocalSearchParams` from `expo-router`.
- Docs: https://docs.expo.dev/router/introduction.md

## Building with EAS

Use EAS to build, sign, and submit the app in the cloud (`eas build`, `eas submit`) and to ship over-the-air updates (`eas update`) — no local Xcode or Android Studio required. Run EAS CLI as `bunx eas-cli <command>` in Bun projects, or `npx eas-cli@latest <command>` otherwise; substitute that for bare `eas` in docs examples.
Docs: https://docs.expo.dev/eas/index.md

## Rules

- If `ios/` and `android/` directories do not exist, they are generated (Continuous Native Generation). Never create or edit them by hand — configure native behavior in `app.json` and config plugins.
- Expo Go only includes its bundled native modules. After adding a library with native code, the app needs a development build: `npx expo run:ios|android` locally, or `eas build --profile development`.
- Prefer recommended Expo modules over third-party libraries, and check your available skills before adding dependencies. Docs: https://docs.expo.dev/versions/latest/index.md

## Project decisions (Caffeine Tracker)

- Android only. Runs in an EAS development build (`eas.json` profile `development`), not Expo Go.
- `data.md` is the source of truth for caffeine data and the model. Domain code in `src/domain/` cites its sections.
- Storage: on-device SQLite only (`src/storage/`). No accounts, no backend. Schema changes: append a migration to `MIGRATIONS` in `src/storage/database.ts`; never edit a shipped one.
- UI: `@expo/ui` (Jetpack Compose) for controls, React Native StyleSheet with tokens from `src/constants/theme.ts` for layout. No hardcoded colors in screens.
- Theme: fixed coffee palette, light and dark, follows the system setting.
- Navigation: bottom tabs Today / History / Settings; adding a drink opens the `log-drink` screen full screen over the tabs, with a native header; saving returns to Today. Settings has a Preferences row that opens the `preferences` screen full screen over the tabs, with a native header (half-life, sleep, units and format, language), and below it an Information row that opens the `information` screen the same way (disclaimers, sources, legal; legal links live in `src/constants/legal.ts` and show greyed out until they have a URL).
- Chart: drawn with `react-native-svg`. Today shows −6 h to +18 h of the model's ±24 h curve (logged part solid, projection dashed), with the sleep threshold, bedtime band, now line and drink markers. Drag along it to read time and mg.
- i18n: English + Spanish (`src/i18n/`). Every user-visible string goes in both `en.ts` and `es.ts`; a test checks the keys match. Language setting: phone (default) / English / Español.
- Time format: phone (default) / 24 h / 12 h, for every time shown and the time pickers. Date format: phone (default) / day first / month first, always weekday + day + short month ("Sun, 20 Dec"). Format through `useI18n().formatTime` / `formatDate`, never `toLocale*String` in screens.
- Units: ml by default, US fl oz option in settings. Coffee dose always in grams.
- Daily totals use local calendar days (midnight). A drink counts on the day it started.
- Level reset: clears only drinks logged before it (`created_at` < reset time); a drink logged later counts even if it started earlier. Resets are not marked on the chart.
- Half-life: one value in hours set by the user (default 5 h, 1.5–9.5 h, 0.5 h steps). No smoker, pill, pregnancy or other modifiers.
- Sleep: bedtime range (default 23:00–00:00, 15 min to 4 h long, may cross midnight; a pick that breaks that moves the other end) and sleep threshold (default 60 mg, 5–200 mg) are set in Settings.
- Daily limit: set in Preferences (default 400 mg, 50–600 mg, 25 mg steps). Used by Today's total and the History chart.
- Logging: home brew only for now. Water ml is shown as a brew ratio and does not change caffeine per gram (data.md §3a). For every method except the espresso family the form asks how much was drunk (ml, prefilled with the whole brew); fraction drunk = ml drunk ÷ water, plain ratio. Drinking time defaults to 5 min for every method.
- Domain logic stays pure TypeScript with colocated `*.test.ts` files. Run `npm test`, `npm run typecheck` and `npm run lint` before finishing.
