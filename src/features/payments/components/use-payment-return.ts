import { useEffect, useRef } from 'react'
import { AppState, Linking } from 'react-native'
import { isPaymentResultUrl } from './gateway-choice'

/**
 * Runs `onReturn` when the user comes back from a payment gateway: the app
 * regains focus or `thproptech://payment-result` opens it. The callback must
 * reload canonical state; the return query is never trusted.
 */
export function usePaymentReturn(onReturn: () => void): void {
  const latest = useRef(onReturn)
  latest.current = onReturn

  useEffect(() => {
    const appState = AppState.addEventListener('change', (state): void => {
      if (state === 'active') latest.current()
    })
    const deepLink = Linking.addEventListener('url', ({ url }): void => {
      if (isPaymentResultUrl(url)) latest.current()
    })
    return (): void => {
      appState.remove()
      deepLink.remove()
    }
  }, [])
}
