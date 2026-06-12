/**
 * Patch react-native-css-interop to prevent crash from printUpgradeWarning.
 *
 * The printUpgradeWarning function calls JSON.stringify on component props
 * via a custom `stringify` helper. That helper uses Object.entries(value),
 * which triggers property getters on React elements. Some getters reference
 * React Navigation context, and accessing them outside the render tree throws:
 *   "Couldn't find a navigation context"
 *
 * This script wraps the stringify helper in a try-catch so the warning is
 * silently skipped instead of crashing the app.
 *
 * Run automatically via the "postinstall" npm script.
 */

import { readFileSync, writeFileSync, existsSync } from 'node:fs'
import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = dirname(fileURLToPath(import.meta.url))
const target = resolve(
  __dirname,
  '..',
  'node_modules',
  'react-native-css-interop',
  'dist',
  'runtime',
  'native',
  'render-component.js'
)

if (!existsSync(target)) {
  console.log('[patch-css-interop] Target file not found, skipping.')
  process.exit(0)
}

let src = readFileSync(target, 'utf-8')

const PATCHED_MARKER = '/* PATCHED: safe-stringify */'

if (src.includes(PATCHED_MARKER)) {
  console.log('[patch-css-interop] Already patched, skipping.')
  process.exit(0)
}

// Replace the stringify function with a try-catch wrapped version
const original = `function stringify(object) {
    const seen = new WeakSet();
    return JSON.stringify(object, function replace(_, value) {
        if (!(value !== null && typeof value === "object")) {
            return value;
        }
        if (seen.has(value)) {
            return "[Circular]";
        }
        seen.add(value);
        const newValue = Array.isArray(value) ? [] : {};
        for (const entry of Object.entries(value)) {
            newValue[entry[0]] = replace(entry[0], entry[1]);
        }
        seen.delete(value);
        return newValue;
    }, 2);
}`

const patched = `${PATCHED_MARKER}
function stringify(object) {
    try {
        const seen = new WeakSet();
        return JSON.stringify(object, function replace(_, value) {
            try {
                if (!(value !== null && typeof value === "object")) {
                    return value;
                }
                if (seen.has(value)) {
                    return "[Circular]";
                }
                seen.add(value);
                const newValue = Array.isArray(value) ? [] : {};
                for (const [k, v] of Object.entries(value)) {
                    try { newValue[k] = replace(k, v); } catch { newValue[k] = "[Getter error]"; }
                }
                seen.delete(value);
                return newValue;
            } catch { return "[Error]"; }
        }, 2);
    } catch {
        return "[stringify failed]";
    }
}`

if (!src.includes(original)) {
  console.log(
    '[patch-css-interop] Could not find target function (version mismatch?), skipping.'
  )
  process.exit(0)
}

src = src.replace(original, patched)
writeFileSync(target, src, 'utf-8')
console.log(
  '[patch-css-interop] ✅ Patched stringify to prevent navigation context crash.'
)
