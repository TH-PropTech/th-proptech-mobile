import expo from 'eslint-config-expo/flat.js'
import { defineConfig, globalIgnores } from 'eslint/config'

export default defineConfig([
  ...expo,
  {
    files: ['**/*.{ts,tsx}'],
    rules: {
      '@typescript-eslint/no-explicit-any': 'error',
      '@typescript-eslint/explicit-function-return-type': 'warn',
      '@typescript-eslint/no-unused-vars': 'error',
      'no-console': 'warn',
      // React Compiler rules that arrived with eslint-config-expo 57; existing screens trip them,
      // so they warn until each file is reworked instead of failing the build.
      'react-hooks/set-state-in-effect': 'warn',
      'react-hooks/purity': 'warn',
      'react-hooks/immutability': 'warn',
      'react-hooks/refs': 'warn',
    },
  },
  globalIgnores([
    '.expo/**',
    'dist/**',
    'coverage/**',
    'node_modules/**',
    'expo-env.d.ts',
    '.claude/**',
  ]),
])
