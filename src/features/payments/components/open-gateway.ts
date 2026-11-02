import { Linking } from 'react-native'
import type { MobilePaymentInit } from '../api/payments-api'
import { shouldOpenGateway } from './gateway-choice'

export const GATEWAY_OPEN_FAILED_MESSAGE = 'Không mở được ứng dụng thanh toán'

/** Opens the gateway page for external providers; Mock Bank stays manual. */
export async function openGateway(init: MobilePaymentInit): Promise<boolean> {
  if (!shouldOpenGateway(init)) return false
  try {
    await Linking.openURL(init.deepLink)
    return true
  } catch {
    throw new Error(GATEWAY_OPEN_FAILED_MESSAGE)
  }
}
