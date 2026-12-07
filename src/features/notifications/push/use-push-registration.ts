import { useCallback, useEffect, useRef } from 'react'
import { isConversationActive } from '@/features/direct-messaging/active-conversation'
import { getPushHref } from '../lib/notification-link'
import * as Notifications from 'expo-notifications'
import { router, type Href } from 'expo-router'
import {
  registerForPushNotifications,
  unregisterFromPushNotifications,
} from './push-registration'

const NOTIFICATIONS_ROUTE = '/notifications' as Href

interface UsePushRegistrationOptions {
  authenticated: boolean
  /** Gọi khi có push đến lúc app đang mở, để làm mới số chưa đọc. */
  onReceived: () => void
}

interface UsePushRegistrationResult {
  /** Hủy token đã đăng ký; gọi trước khi xóa phiên đăng nhập. */
  unregister: () => Promise<void>
}

/**
 * Khi đã đăng nhập: đăng ký push token, hiện thông báo lúc app đang mở và mở
 * màn thông báo khi người dùng chạm vào push.
 */
export function usePushRegistration({
  authenticated,
  onReceived,
}: UsePushRegistrationOptions): UsePushRegistrationResult {
  const tokenRef = useRef<string | null>(null)
  const onReceivedRef = useRef(onReceived)

  useEffect(() => {
    onReceivedRef.current = onReceived
  }, [onReceived])

  useEffect(() => {
    if (!authenticated) return
    let cancelled = false

    Notifications.setNotificationHandler({
      handleNotification: (notification?: Notifications.Notification) => {
        const quiet = isConversationActive(
          notification?.request?.content?.data as Record<string, unknown> | null
        )
        return Promise.resolve({
          shouldShowBanner: !quiet,
          shouldShowList: !quiet,
          shouldPlaySound: !quiet,
          shouldSetBadge: false,
        })
      },
    })

    const received = Notifications.addNotificationReceivedListener(() =>
      onReceivedRef.current()
    )
    const response = Notifications.addNotificationResponseReceivedListener(
      event =>
        router.push(
          getPushHref(
            event?.notification?.request?.content?.data,
            NOTIFICATIONS_ROUTE as string
          ) as typeof NOTIFICATIONS_ROUTE
        )
    )

    registerForPushNotifications()
      .then(result => {
        if (cancelled) return
        tokenRef.current = result.status === 'registered' ? result.token : null
      })
      .catch((error: unknown) =>
        console.warn('Push registration failed:', error)
      )

    Notifications.getLastNotificationResponseAsync()
      .then(last => {
        if (cancelled || !last) return
        router.push(
          getPushHref(
            last?.notification?.request?.content?.data,
            NOTIFICATIONS_ROUTE as string
          ) as typeof NOTIFICATIONS_ROUTE
        )
        Notifications.clearLastNotificationResponse()
      })
      .catch((error: unknown) =>
        console.warn('Failed to read last notification response:', error)
      )

    return () => {
      cancelled = true
      received.remove()
      response.remove()
    }
  }, [authenticated])

  const unregister = useCallback(async (): Promise<void> => {
    const token = tokenRef.current
    tokenRef.current = null
    await unregisterFromPushNotifications(token)
  }, [])

  return { unregister }
}
