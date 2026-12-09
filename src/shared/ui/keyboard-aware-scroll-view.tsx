import { cssInterop } from 'nativewind'
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller'

// NativeWind has no mapping for the library component by default.
cssInterop(KeyboardAwareScrollView, {
  className: 'style',
  contentContainerClassName: 'contentContainerStyle',
})

export { KeyboardAwareScrollView }
