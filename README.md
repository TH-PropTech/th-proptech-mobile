# TH PropTech Mobile

Customer mobile application for the TH PropTech rental journey.

## Stack

- Expo SDK 56 and Expo Router
- React Native 0.85
- NativeWind 4 with Tailwind CSS
- Local shadcn-style accessible UI primitives
- Vitest for pure domain logic

## Run

```bash
corepack pnpm install
corepack pnpm exec expo install --fix
corepack pnpm start
```

The current repository backend only exposes foundation APIs, so the app uses a
typed mock repository. Replace `src/data/repository.ts` with HTTP calls while
keeping its return contracts stable.

## Quality

```bash
corepack pnpm typecheck
corepack pnpm test
corepack pnpm check:lines
```
