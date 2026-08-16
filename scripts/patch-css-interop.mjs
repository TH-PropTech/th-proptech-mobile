/**
 * Patch react-native-css-interop:
 * 1. Prevent crash from printUpgradeWarning and createAnimatedComponent in render-component.js
 * 2. Remove hardcoded 'react-native-worklets/plugin' from babel.js for Reanimated v3 compatibility
 * 3. Disable unsafe native Reanimated require in native-interop.js and render-component.js
 *
 * Run automatically via the "postinstall" npm script.
 */

import { readFileSync, writeFileSync, existsSync } from 'node:fs'
import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = dirname(fileURLToPath(import.meta.url))

// Patch 1: render-component.js (safe Animated + safe stringify)
const renderComponentTarget = resolve(
  __dirname,
  '..',
  'node_modules',
  'react-native-css-interop',
  'dist',
  'runtime',
  'native',
  'render-component.js'
)

if (existsSync(renderComponentTarget)) {
  let src = readFileSync(renderComponentTarget, 'utf-8')

  // Patch stringify
  const originalStringify = `function stringify(object) {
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

  const safeStringify = `function stringify(object) {
    try {
        const seen = new WeakSet();
        return JSON.stringify(object, function replace(_, value) {
            try {
                if (!(value !== null && typeof value === "object")) return value;
                if (seen.has(value)) return "[Circular]";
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

  if (src.includes(originalStringify)) {
    src = src.replace(originalStringify, safeStringify)
  }

  // Safe createAnimatedComponent (uses standard React Native Animated)
  const safeCreateAnimated = `function _getAnimatedModule() {
    try {
        const _rn = require("react-native");
        return _rn.Animated || {};
    } catch {
        return {};
    }
}
function createAnimatedComponent(Component) {
    if (animatedCache.has(Component)) {
        return animatedCache.get(Component);
    }
    else if (Component.displayName?.startsWith("AnimatedComponent")) {
        return Component;
    }
    const Animated = _getAnimatedModule();
    if (!Animated || typeof Animated.createAnimatedComponent !== "function") {
        return Component;
    }
    const AnimatedComponent = Animated.createAnimatedComponent(Component);
    AnimatedComponent.displayName = \`Animated.\${Component.displayName || Component.name || "Unknown"}\`;
    animatedCache.set(Component, AnimatedComponent);
    return AnimatedComponent;
}`

  // Replace any existing createAnimatedComponent definition
  const createAnimRegex =
    /function createAnimatedComponent\(Component\)[\s\S]*?return AnimatedComponent;\s*\}/
  if (createAnimRegex.test(src)) {
    src = src.replace(createAnimRegex, safeCreateAnimated)
  }

  // Replace useAnimatedStyle
  src = src.replace(
    /const \{ useAnimatedStyle \} = require\("react-native-reanimated"\);[\s\S]*?\}, \[possiblyAnimatedProps\.style\]\);/,
    'props = { ...props, ...possiblyAnimatedProps };'
  )

  writeFileSync(renderComponentTarget, src, 'utf-8')
  console.log(
    '[patch-css-interop] ✅ Patched render-component.js (safe stringify & React Native Animated).'
  )
}

// Patch 2: babel.js (remove hardcoded 'react-native-worklets/plugin')
const babelTarget = resolve(
  __dirname,
  '..',
  'node_modules',
  'react-native-css-interop',
  'babel.js'
)

if (existsSync(babelTarget)) {
  const cleanBabel = `module.exports = function () {
  return {
    plugins: [
      require("./dist/babel-plugin").default,
      [
        "@babel/plugin-transform-react-jsx",
        {
          runtime: "automatic",
          importSource: "react-native-css-interop",
        },
      ],
    ],
  };
};
`
  writeFileSync(babelTarget, cleanBabel, 'utf-8')
  console.log(
    '[patch-css-interop] ✅ Patched babel.js to remove hardcoded react-native-worklets/plugin.'
  )
}

// Patch 3: native-interop.js (bypass Reanimated TurboModule crash completely)
const nativeInteropTarget = resolve(
  __dirname,
  '..',
  'node_modules',
  'react-native-css-interop',
  'dist',
  'runtime',
  'native',
  'native-interop.js'
)

if (existsSync(nativeInteropTarget)) {
  let interopSrc = readFileSync(nativeInteropTarget, 'utf-8')

  if (!interopSrc.includes('/* PATCHED: safe-reanimated */')) {
    interopSrc =
      '/* PATCHED: safe-reanimated */\nfunction _safeReanimated() { return {}; }\n' +
      interopSrc
  }

  interopSrc = interopSrc.replace(
    /const \{ makeMutable, withRepeat, withSequence \} = require\("react-native-reanimated"\);/g,
    'return;'
  )

  interopSrc = interopSrc.replace(
    /const \{ cancelAnimation \} = require\("react-native-reanimated"\);/g,
    'return;'
  )

  interopSrc = interopSrc.replace(
    /const \{ makeMutable, withTiming, withDelay, Easing \} = require\("react-native-reanimated"\);/g,
    'return;'
  )

  writeFileSync(nativeInteropTarget, interopSrc, 'utf-8')
  console.log(
    '[patch-css-interop] ✅ Patched native-interop.js to completely disable native Reanimated calls.'
  )
}
