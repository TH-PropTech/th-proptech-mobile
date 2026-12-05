import { describe, expect, it, vi } from 'vitest'

import { RealtimeClient, toWebSocketUrl } from './realtime-client'

const appState = vi.hoisted(() => ({
  handler: undefined as undefined | ((state: string) => void),
}))
vi.mock('react-native', () => ({
  AppState: {
    currentState: 'active',
    addEventListener: (_: string, handler: (state: string) => void) => {
      appState.handler = handler
      return { remove: vi.fn() }
    },
  },
}))
vi.mock('@/shared/api/api-client', () => ({
  DEFAULT_API_URL: 'https://api.example.com/api/v1',
  getAuthToken: () => 'token',
}))

class FakeSocket {
  sent: string[] = []
  closed = false
  onopen: (() => void) | null = null
  onmessage: ((event: { data: string }) => void) | null = null
  onclose: (() => void) | null = null
  send(data: string): void {
    this.sent.push(data)
  }
  close(): void {
    this.closed = true
  }
}

function setup() {
  const sockets: FakeSocket[] = []
  const client = new RealtimeClient({
    url: 'wss://x/ws/notifications',
    getToken: () => 'token',
    createSocket: () => {
      const socket = new FakeSocket()
      sockets.push(socket)
      return socket as unknown as WebSocket
    },
  })
  return { client, sockets }
}

describe('RealtimeClient', () => {
  it('đổi API URL sang wss /ws/notifications', () => {
    expect(toWebSocketUrl('https://api.example.com/api/v1')).toBe(
      'wss://api.example.com/ws/notifications'
    )
  })

  it('xác thực bằng message auth và chỉ chuyển đúng sự kiện', () => {
    const { client, sockets } = setup()
    const handler = vi.fn()
    client.on('chat:message', handler)
    sockets[0]?.onopen?.()
    expect(sockets[0]?.sent[0]).toBe(
      JSON.stringify({ event: 'auth', data: { token: 'token' } })
    )
    sockets[0]?.onmessage?.({
      data: JSON.stringify({ event: 'chat:message', data: 1 }),
    })
    sockets[0]?.onmessage?.({
      data: JSON.stringify({ event: 'chat:read', data: 2 }),
    })
    expect(handler).toHaveBeenCalledTimes(1)
    expect(handler).toHaveBeenCalledWith(1)
  })

  it('vào nền thì đóng, quay lại thì kết nối lại và gọi onReconnected', () => {
    const { client, sockets } = setup()
    const onReconnected = vi.fn()
    client.on('chat:message', vi.fn(), onReconnected)
    sockets[0]?.onopen?.()

    appState.handler?.('background')
    expect(sockets[0]?.closed).toBe(true)

    appState.handler?.('active')
    expect(sockets).toHaveLength(2)
    sockets[1]?.onopen?.()
    expect(onReconnected).toHaveBeenCalledTimes(1)
  })

  it('người nghe cuối rời đi thì đóng kết nối', () => {
    const { client, sockets } = setup()
    const off = client.on('chat:message', vi.fn())
    off()
    expect(sockets[0]?.closed).toBe(true)
  })
})
