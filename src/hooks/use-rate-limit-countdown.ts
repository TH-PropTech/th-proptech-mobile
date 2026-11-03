import { useCallback, useEffect, useState } from 'react'
import { secondsUntil } from '@/shared/api/rate-limit'

export interface RateLimitCountdown {
  /** Số giây còn lại; 0 khi không bị chặn hoặc đã hết giờ. */
  remaining: number
  start: (seconds: number) => void
  clear: () => void
}

/** Đếm ngược thời gian chờ sau lỗi 429, để màn hình khoá nút gửi và tự mở lại khi hết giờ. */
export function useRateLimitCountdown(): RateLimitCountdown {
  const [endsAt, setEndsAt] = useState<number | null>(null)
  const [remaining, setRemaining] = useState(0)

  useEffect(() => {
    if (endsAt === null) return undefined

    const tick = (): void => {
      const left = secondsUntil(endsAt, Date.now())
      setRemaining(left)
      if (left === 0) setEndsAt(null)
    }

    tick()
    const timer = setInterval(tick, 500)
    return (): void => clearInterval(timer)
  }, [endsAt])

  const start = useCallback((seconds: number): void => {
    setRemaining(seconds)
    setEndsAt(Date.now() + seconds * 1000)
  }, [])

  const clear = useCallback((): void => {
    setEndsAt(null)
    setRemaining(0)
  }, [])

  return { remaining, start, clear }
}
