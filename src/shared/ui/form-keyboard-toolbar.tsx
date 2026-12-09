import { KeyboardToolbar } from 'react-native-keyboard-controller'

/** Library toolbar height (not exported by the package), 16dp breathing room included. */
export const FORM_TOOLBAR_SCROLL_OFFSET = 16 + 42

/** Prev / Next / Done bar above the keyboard. Render once per multi-field form. */
export function FormKeyboardToolbar(): React.ReactElement {
  return <KeyboardToolbar doneText="Xong" />
}
