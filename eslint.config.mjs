import expo from 'eslint-config-expo/flat.js'
import { defineConfig, globalIgnores } from 'eslint/config'

export default defineConfig([
  ...expo,
  {
    files: ['**/*.{ts,tsx}'],
    rules: {
      '@typescript-eslint/no-explicit-any': 'error',
      '@typescript-eslint/explicit-function-return-type': 'off',
      '@typescript-eslint/no-unused-vars': 'error',
      'no-console': ['warn', { allow: ['warn', 'error'] }],
    },
  },
  globalIgnores([
    '.expo/**',
    'dist/**',
    'coverage/**',
    'node_modules/**',
    'expo-env.d.ts',
  ]),
])
