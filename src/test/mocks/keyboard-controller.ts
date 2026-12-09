import { vi } from 'vitest'

// Plain stand-ins so component tests do not load native keyboard modules.
vi.mock('react-native-keyboard-controller', () => ({
  KeyboardProvider: 'KeyboardProvider',
  KeyboardAvoidingView: 'KeyboardAvoidingView',
  KeyboardAwareScrollView: 'KeyboardAwareScrollView',
  KeyboardStickyView: 'KeyboardStickyView',
  KeyboardToolbar: 'KeyboardToolbar',
  useKeyboardAnimation: () => ({
    height: { value: 0 },
    progress: { value: 0 },
  }),
  useReanimatedKeyboardAnimation: () => ({
    height: { value: 0 },
    progress: { value: 0 },
  }),
}))

// The interop wrapper pulls in nativewind, which cannot load under Vitest.
vi.mock('@/shared/ui/keyboard-aware-scroll-view', () => ({
  KeyboardAwareScrollView: 'KeyboardAwareScrollView',
}))
