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

### Android on Windows

Use `pnpm android:win` instead of `pnpm android`. It builds through a `subst`
drive mapped to the repo root, because ninja 1.10 (CMake 3.22.1) fails on
paths over 260 characters, and it clears `android/build` and `android/app/.cxx`
when the build root changes (autolinking caches absolute paths). After a pull
that changes dependencies, run `pnpm android:win -Clean` to reinstall
`node_modules` and drop the Android caches. Extra arguments are passed to
`expo run:android`.

The current repository backend only exposes foundation APIs, so the app uses a
typed mock repository. Replace `src/data/repository.ts` with HTTP calls while
keeping its return contracts stable.

## Quality

```bash
corepack pnpm typecheck
corepack pnpm test
corepack pnpm check:lines
```
