# Caffeine Tracker

Android caffeine tracker built with Expo (SDK 58), Expo Router and TypeScript. The caffeine data and model are specified in [data.md](data.md).

## Run it

The app runs in a custom **development build** made by EAS (cloud), not Expo Go.

1. Log in to Expo once: `npx eas-cli@latest login`
2. Link the project once: `npx eas-cli@latest init`
3. Build the dev client APK: `npx eas-cli@latest build --profile development --platform android`, then install it on the phone from the link EAS gives.
4. Start the bundler: `npm start` and open the project from the dev client.

Rebuild the dev client only after adding a library with native code. JavaScript changes need only `npm start`.

## Scripts

| Command             | What it does                  |
| ------------------- | ----------------------------- |
| `npm start`         | Start Metro for the dev build |
| `npm test`          | Jest unit tests               |
| `npm run typecheck` | TypeScript check              |
| `npm run lint`      | ESLint                        |

## Layout

```
src/
  app/            Expo Router routes only: (tabs)/index, history, settings; log-drink (form sheet)
  screens/        Screen bodies rendered by the routes
  components/     Shared UI (Screen, ThemedText, ThemedView)
  domain/         Pure TypeScript caffeine logic, no React (unit tested)
    pharmacokinetics.ts   Gut → body → elimination simulation, 1-min steps
    projection.ts         Now / ±24 h curve / bedtime value / below-threshold time
    half-life.ts          Presets and modifiers
    limits.ts             Daily totals (local midnight) and limits
    drinks/               Home-brew formula and serving defaults
  storage/        SQLite schema, migrations, drinks and settings repositories
  hooks/          useSettings, useRecentDrinks, useProjection, useNow, useTheme
  i18n/           English + Spanish strings, language follows the phone
  constants/      Theme tokens (coffee palette, light/dark), sources
```

## Status

Scaffold and core model. Today shows the model's numbers as text, and the add-drink sheet has a temporary quick-add list. The curve, the full logging flow, history and settings controls come next.
