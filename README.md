# TH PropTech Mobile

Customer mobile application for the TH PropTech rental journey.

## Stack

- Expo SDK 57 and Expo Router
- React Native 0.86
- NativeWind 4 with Tailwind CSS
- Local shadcn-style accessible UI primitives
- Vitest for pure domain logic

## Requirements

- Node 22 (`.nvmrc`) and pnpm via corepack (`packageManager` in `package.json`)
- Android SDK 36, NDK 27.1.12297006, JDK 17 and CMake 3.31.6 for Android builds
- `.env` (see `.env.example`) and `google-services.json`, both gitignored

## Run

```bash
corepack pnpm install
corepack pnpm exec expo install --check
corepack pnpm start
```

Use `expo install --check` rather than `--fix`: some native packages are pinned on
purpose and `--fix` would move them.

The app uses `expo-dev-client` and native modules, so it does not run in Expo Go.

### Android on Windows

Full setup guide (Vietnamese), from a clean machine to a running app, with
common errors: [docs/huong-dan-chay-android-windows.md](docs/huong-dan-chay-android-windows.md).

In short:

1. Build from the real path, not from a `subst` drive. Expo autolinking resolves
   packages to their real path, so a `subst` build root makes Gradle and Kotlin
   fail with `this and base files have different roots`.
2. Generate `android/` first, then point Gradle at CMake 3.31.6. The default
   CMake 3.22.1 ships ninja 1.10, which fails on paths over 260 characters:

   ```powershell
   corepack pnpm exec expo prebuild --platform android --clean
   $sdk = $env:ANDROID_HOME -replace '\\','\\' -replace ':','\:'
   Set-Content android\local.properties -Encoding ascii -Value "sdk.dir=$sdk`ncmake.dir=$sdk\\cmake\\3.31.6"
   corepack pnpm android
   ```

   Repeat the `local.properties` step after every `prebuild --clean`.

The current repository backend only exposes foundation APIs, so the app uses a
typed mock repository. Replace `src/data/repository.ts` with HTTP calls while
keeping its return contracts stable.

## Quality

```bash
corepack pnpm typecheck
corepack pnpm test
corepack pnpm check:lines
```
