import { AppState, type AppStateStatus } from 'react-native'
import { DEFAULT_API_URL, getAuthToken } from '@/shared/api/api-client'

type Handler = (data: unknown) => void
type Listener = { event: string; handler: Handler; onReconnected?: () => void }

const RECONNECT_DELAYS_MS = [1_000, 2_000, 5_000, 10_000] as const

export function toWebSocketUrl(apiUrl: string): string {
  const match = /^(https?):\/\/([^/]+)/.exec(apiUrl)
  if (!match) throw new Error('API URL không hợp lệ')
  return `${match[1] === 'https' ? 'wss' : 'ws'}://${match[2]}/ws/notifications`
}

/**
 * Kết nối realtime dùng chung (`/ws/notifications`, giao thức `{ event, data }`).
 * Chỉ mở khi có người nghe và app ở tiền cảnh; vào nền thì đóng (tin đến qua push),
 * quay lại thì kết nối lại và gọi `onReconnected` để lấy bù.
 */
export class RealtimeClient {
  private readonly listeners = new Set<Listener>()
  private socket: WebSocket | undefined
  private timer: ReturnType<typeof setTimeout> | undefined
  private attempt = 0
  private hasConnected = false
  private appState: AppStateStatus = AppState.currentState
  private appStateSub: { remove: () => void } | undefined

  constructor(
    private readonly options: {
      url?: string
      getToken?: () => string | null
      createSocket?: (url: string) => WebSocket
    } = {}
  ) {}

  on(event: string, handler: Handler, onReconnected?: () => void): () => void {
    const listener: Listener = onReconnected
      ? { event, handler, onReconnected }
      : { event, handler }
    this.listeners.add(listener)
    if (this.listeners.size === 1) {
      this.appState = AppState.currentState
      this.appStateSub = AppState.addEventListener('change', state =>
        this.handleAppState(state)
      )
    }
    this.connect()
    return () => {
      this.listeners.delete(listener)
      if (this.listeners.size === 0) {
        this.appStateSub?.remove()
        this.appStateSub = undefined
        this.close()
        this.hasConnected = false
      }
    }
  }

  private handleAppState(state: AppStateStatus): void {
    this.appState = state
    if (state === 'active') this.connect()
    else this.close()
  }

  private connect(): void {
    if (this.socket || this.listeners.size === 0) return
    if (this.appState !== 'active') return
    const token = (this.options.getToken ?? getAuthToken)()
    if (!token) return

    const url = this.options.url ?? toWebSocketUrl(DEFAULT_API_URL)
    const socket = this.options.createSocket
      ? this.options.createSocket(url)
      : new WebSocket(url)
    this.socket = socket
    socket.onopen = () => {
      socket.send(JSON.stringify({ event: 'auth', data: { token } }))
      const reconnected = this.hasConnected
      this.hasConnected = true
      this.attempt = 0
      if (reconnected) {
        for (const listener of [...this.listeners]) listener.onReconnected?.()
      }
    }
    socket.onmessage = event => this.handleMessage(event.data)
    socket.onclose = () => {
      if (this.socket !== socket) return
      this.socket = undefined
      this.scheduleReconnect()
    }
  }

  private scheduleReconnect(): void {
    if (this.listeners.size === 0 || this.appState !== 'active') return
    const delay =
      RECONNECT_DELAYS_MS[
        Math.min(this.attempt, RECONNECT_DELAYS_MS.length - 1)
      ]
    this.attempt += 1
    this.timer = setTimeout(() => {
      this.timer = undefined
      this.connect()
    }, delay)
  }

  private close(): void {
    if (this.timer) clearTimeout(this.timer)
    this.timer = undefined
    const socket = this.socket
    this.socket = undefined
    socket?.close()
  }

  private handleMessage(raw: unknown): void {
    if (typeof raw !== 'string') return
    let message: unknown
    try {
      message = JSON.parse(raw)
    } catch {
      return
    }
    if (typeof message !== 'object' || message === null) return
    const { event, data } = message as { event?: unknown; data?: unknown }
    if (typeof event !== 'string') return
    for (const listener of [...this.listeners]) {
      if (listener.event === event) listener.handler(data)
    }
  }
}

/** Một kết nối cho cả app. */
export const realtime = new RealtimeClient()
