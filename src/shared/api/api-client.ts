import { Platform } from 'react-native'

import Constants from 'expo-constants'
import type { ApiErrorBody, ApiResponse } from './api-response'
import * as SecureStore from 'expo-secure-store'

const getDevHostIp = (): string | null => {
  if (typeof __DEV__ === 'undefined' || !__DEV__) return null
  const hostUri = Constants.expoConfig?.hostUri
  return hostUri ? (hostUri.split(':')[0] ?? null) : null
}

const devIp = getDevHostIp()

export const DEFAULT_API_URL =
  process.env.EXPO_PUBLIC_API_URL ||
  (devIp ? `http://${devIp}:3001/api/v1` : null) ||
  (Platform.select({
    android: 'http://10.0.2.2:3001/api/v1',
    ios: 'http://localhost:3001/api/v1',
    default: 'http://localhost:3001/api/v1',
  }) as string)

let authToken: string | null = null
let refreshToken: string | null = null

export async function initApiClient(): Promise<{
  accessToken: string | null
  refreshToken: string | null
}> {
  try {
    authToken = await SecureStore.getItemAsync('accessToken')
    refreshToken = await SecureStore.getItemAsync('refreshToken')
  } catch (err) {
    console.error('Failed to load persisted tokens:', err)
  }
  return { accessToken: authToken, refreshToken }
}

// Serialized per key so an older write (e.g. a stale refresh racing a logout)
// can never land after a newer one and resurrect a dead/wrong token.
const persistTails = new Map<string, Promise<void>>()

function persistToken(key: string, token: string | null): Promise<void> {
  const previous = persistTails.get(key) ?? Promise.resolve()
  const next = previous.then(async () => {
    try {
      if (token) await SecureStore.setItemAsync(key, token)
      else await SecureStore.deleteItemAsync(key)
    } catch (err) {
      globalThis.console.warn(`Failed to persist ${key}:`, err)
    }
  })
  persistTails.set(key, next)
  return next
}

/** Sets the in-memory token synchronously; resolves once persisted (never rejects). */
export function setAuthToken(token: string | null): Promise<void> {
  authToken = token
  return persistToken('accessToken', token)
}

export function getAuthToken(): string | null {
  return authToken
}

export function setRefreshToken(token: string | null): Promise<void> {
  refreshToken = token
  return persistToken('refreshToken', token)
}

export function getRefreshToken(): string | null {
  return refreshToken
}

type SessionExpiredListener = () => void
const sessionExpiredListeners = new Set<SessionExpiredListener>()

/** Subscribe to forced session end (refresh token rejected). Returns unsubscribe. */
export function onSessionExpired(cb: SessionExpiredListener): () => void {
  sessionExpiredListeners.add(cb)
  return () => {
    sessionExpiredListeners.delete(cb)
  }
}

async function expireSession(): Promise<void> {
  await Promise.all([setAuthToken(null), setRefreshToken(null)])
  for (const cb of [...sessionExpiredListeners]) {
    try {
      cb()
    } catch (err) {
      globalThis.console.warn('Session expired listener failed:', err)
    }
  }
}

interface RefreshResponseData {
  accessToken: string
  refreshToken: string
}

let refreshTokenPromise: Promise<RefreshResponseData | null> | null = null

type RequestOptions = Omit<RequestInit, 'body'> & {
  body?: unknown
  timeoutMs?: number
}

export class ApiClientError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly body: ApiErrorBody | null
  ) {
    super(message)
    this.name = 'ApiClientError'
  }
}

function normalizeBase(baseUrl: string): string {
  return baseUrl.endsWith('/') ? baseUrl : `${baseUrl}/`
}

/**
 * Refresh tokens (single-flight). Resolves null only when the server rejected
 * the refresh token (401/403/invalid) - session is then cleared. Transient
 * failures (5xx/429/network) throw and keep the session.
 */
function refreshSession(
  normalizedBase: string
): Promise<RefreshResponseData | null> {
  if (refreshTokenPromise) return refreshTokenPromise
  const activeRefreshToken = getRefreshToken()
  if (!activeRefreshToken) return Promise.resolve(null)

  const p: Promise<RefreshResponseData | null> = (async () => {
    const controller = new AbortController()
    const timeoutId = setTimeout(() => controller.abort(), 15000)
    try {
      let refreshRes: Response
      let refreshText: string
      try {
        refreshRes = await fetch(`${normalizedBase}auth/refresh`, {
          method: 'POST',
          headers: {
            Accept: 'application/json',
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ refreshToken: activeRefreshToken }),
          signal: controller.signal,
        })
        refreshText = await refreshRes.text()
      } catch (err) {
        if (err instanceof Error && err.name === 'AbortError') {
          throw new Error('Kết nối tới máy chủ quá hạn (Timeout)')
        }
        throw err
      }

      if (refreshRes.status === 401 || refreshRes.status === 403) {
        await expireSession()
        return null
      }
      if (!refreshRes.ok) {
        throw new ApiClientError(
          'Không thể làm mới phiên đăng nhập',
          refreshRes.status,
          null
        )
      }

      let refreshPayload: ApiResponse<RefreshResponseData> | null = null
      try {
        refreshPayload = refreshText.trim()
          ? (JSON.parse(refreshText) as ApiResponse<RefreshResponseData>)
          : null
      } catch {
        throw new ApiClientError(
          'Phản hồi làm mới phiên không hợp lệ',
          refreshRes.status,
          null
        )
      }
      if (refreshPayload?.success && refreshPayload.data?.accessToken) {
        const data = refreshPayload.data
        await Promise.all([
          setAuthToken(data.accessToken),
          setRefreshToken(data.refreshToken),
        ])
        return data
      }
      // 2xx but token rejected / malformed -> invalid token
      await expireSession()
      return null
    } finally {
      clearTimeout(timeoutId)
    }
  })()

  refreshTokenPromise = p
  const clear = (): void => {
    if (refreshTokenPromise === p) refreshTokenPromise = null
  }
  p.then(clear, clear)
  return p
}

/** Result of an authorized fetch; call `done()` once the body has been read. */
export interface AuthorizedFetchResult {
  response: Response
  done: () => void
}

/**
 * fetch with Bearer token, one 401-refresh retry, and a fresh
 * AbortController+timeout per attempt. The timeout of the returned attempt stays
 * armed until `done()` so body reads are covered. Fetch/timeouts surface as
 * ApiClientError(status 0); refresh errors propagate unchanged.
 */
export async function authorizedFetch(
  url: string,
  init: Omit<RequestInit, 'signal'> & { headers?: HeadersInit },
  options: { timeoutMs?: number; baseUrl?: string; skipRefresh?: boolean } = {}
): Promise<AuthorizedFetchResult> {
  const { timeoutMs = 15000, baseUrl = DEFAULT_API_URL, skipRefresh } = options

  let sentToken: string | null = null
  const attempt = async (): Promise<AuthorizedFetchResult> => {
    const headers = new Headers(init.headers)
    const token = getAuthToken()
    sentToken = token
    if (token) headers.set('Authorization', `Bearer ${token}`)
    const controller = new AbortController()
    const timeoutId = setTimeout(() => controller.abort(), timeoutMs)
    try {
      const response = await fetch(url, {
        ...init,
        headers,
        signal: controller.signal,
      })
      return { response, done: () => clearTimeout(timeoutId) }
    } catch (err) {
      clearTimeout(timeoutId)
      if (err instanceof Error && err.name === 'AbortError') {
        throw new Error('Kết nối tới máy chủ quá hạn (Timeout)')
      }
      throw err
    }
  }

  let result = await attempt()
  if (
    result.response.status === 401 &&
    !skipRefresh &&
    getRefreshToken() !== null
  ) {
    // Token already rotated by a concurrent refresh: just retry.
    const rotated = getAuthToken() !== null && getAuthToken() !== sentToken
    const newTokens = rotated
      ? { accessToken: getAuthToken() }
      : await refreshSession(normalizeBase(baseUrl))
    if (newTokens?.accessToken) {
      // Only now discard the original 401 response; its timer stays armed
      // (for the caller's body read) until we actually have a replacement.
      result.done()
      result = await attempt()
    }
  }
  return result
}

/**
 * Multipart upload through XMLHttpRequest. Expo's fetch stalls on file parts
 * (the request hangs until the timeout aborts it), while React Native's XHR
 * streams `{ uri, name, type }` parts natively. Same Bearer + one 401-refresh
 * retry as authorizedFetch; the form is re-read from disk on the retry.
 */
async function sendFormData(
  url: string,
  body: FormData,
  options: { timeoutMs: number; baseUrl: string; skipRefresh: boolean }
): Promise<Response> {
  const send = (token: string | null): Promise<Response> =>
    new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest()
      xhr.open('POST', url)
      xhr.setRequestHeader('Accept', 'application/json')
      if (token) xhr.setRequestHeader('Authorization', `Bearer ${token}`)
      xhr.timeout = options.timeoutMs
      xhr.onload = (): void =>
        resolve(new Response(xhr.responseText, { status: xhr.status }))
      xhr.onerror = (): void =>
        reject(new Error('Không kết nối được tới máy chủ'))
      xhr.ontimeout = (): void =>
        reject(new Error('Kết nối tới máy chủ quá hạn (Timeout)'))
      xhr.send(body)
    })

  const sentToken = getAuthToken()
  let response = await send(sentToken)
  if (
    response.status === 401 &&
    !options.skipRefresh &&
    getRefreshToken() !== null
  ) {
    const rotated = getAuthToken() !== null && getAuthToken() !== sentToken
    const newTokens = rotated
      ? { accessToken: getAuthToken() }
      : await refreshSession(normalizeBase(options.baseUrl))
    if (newTokens?.accessToken) response = await send(getAuthToken())
  }
  return response
}

export class ApiClient {
  private readonly baseUrl: string

  constructor(baseUrl: string = DEFAULT_API_URL) {
    this.baseUrl = baseUrl
  }

  async get<TData>(path: string, options: RequestOptions = {}): Promise<TData> {
    return this.request<TData>(path, { ...options, method: 'GET' })
  }

  async getWithMeta<TData>(
    path: string,
    options: RequestOptions = {}
  ): Promise<{ data: TData; headers: Headers }> {
    return this.requestWithMeta<TData>(path, { ...options, method: 'GET' })
  }

  async post<TData>(
    path: string,
    body: unknown,
    options: Omit<RequestOptions, 'body' | 'method'> = {}
  ): Promise<TData> {
    return this.request<TData>(path, { ...options, method: 'POST', body })
  }

  async patch<TData>(path: string, body: unknown): Promise<TData> {
    return this.request<TData>(path, { method: 'PATCH', body })
  }

  async put<TData>(path: string, body: unknown): Promise<TData> {
    return this.request<TData>(path, { method: 'PUT', body })
  }

  async getBlob(path: string): Promise<Blob> {
    const normalizedBase = normalizeBase(this.baseUrl)
    const normalizedPath = path.startsWith('/') ? path.slice(1) : path
    const { response, done } = await authorizedFetch(
      `${normalizedBase}${normalizedPath}`,
      {
        headers: {
          Accept:
            'application/pdf, application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        },
      },
      { baseUrl: this.baseUrl }
    )
    try {
      if (!response.ok) {
        throw new ApiClientError(
          'Không tải được tài liệu bảo vệ',
          response.status,
          null
        )
      }
      try {
        return await response.blob()
      } catch (err) {
        throw new Error(
          `Không đọc được nội dung tài liệu: ${
            err instanceof Error ? err.message : String(err)
          }`
        )
      }
    } finally {
      done()
    }
  }

  async delete<TData>(
    path: string,
    options: RequestOptions = {}
  ): Promise<TData> {
    return this.request<TData>(path, { ...options, method: 'DELETE' })
  }

  private async request<TData>(
    path: string,
    options: RequestOptions
  ): Promise<TData> {
    const { data } = await this.requestWithMeta<TData>(path, options)
    return data
  }

  private async requestWithMeta<TData>(
    path: string,
    options: RequestOptions
  ): Promise<{ data: TData; headers: Headers }> {
    const { body, timeoutMs = 15000, ...requestInit } = options
    const headers = new Headers(options.headers)

    headers.set('Accept', 'application/json')

    if (body !== undefined && !(body instanceof FormData)) {
      headers.set('Content-Type', 'application/json')
    }

    const init: Omit<RequestInit, 'signal'> = { ...requestInit, headers }
    delete (init as { signal?: unknown }).signal

    if (body !== undefined) {
      if (body instanceof FormData) {
        init.body = body as unknown as BodyInit
      } else {
        init.body = JSON.stringify(body)
      }
    }

    const normalizedBase = normalizeBase(this.baseUrl)
    const normalizedPath = path.startsWith('/') ? path.slice(1) : path
    const url = `${normalizedBase}${normalizedPath}`

    const readPayload = async (
      nextResponse: Response
    ): Promise<ApiResponse<TData>> => {
      if (nextResponse.status === 204) {
        return {
          success: true,
          data: undefined as TData,
          error: null,
          meta: null,
        }
      }
      const raw = await nextResponse.text()
      if (!raw.trim()) {
        return {
          success: true,
          data: undefined as TData,
          error: null,
          meta: null,
        }
      }
      try {
        return JSON.parse(raw) as ApiResponse<TData>
      } catch {
        throw new ApiClientError(
          nextResponse.ok
            ? 'Phản hồi từ máy chủ không hợp lệ'
            : `Máy chủ trả về lỗi (${nextResponse.status})`,
          nextResponse.status,
          null
        )
      }
    }

    const isRefreshCall = path.includes('/auth/refresh')
    const { response, done } =
      body instanceof FormData
        ? {
            response: await sendFormData(url, body, {
              timeoutMs,
              baseUrl: this.baseUrl,
              skipRefresh: isRefreshCall,
            }),
            done: (): void => undefined,
          }
        : await authorizedFetch(url, init, {
            timeoutMs,
            baseUrl: this.baseUrl,
            skipRefresh: isRefreshCall,
          })
    let payload: ApiResponse<TData>
    try {
      payload = await readPayload(response)
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') {
        throw new Error('Kết nối tới máy chủ quá hạn (Timeout)')
      }
      throw err
    } finally {
      done()
    }

    if (!response.ok || !payload.success) {
      throw new ApiClientError(
        payload.error?.message ?? 'API request failed',
        response.status,
        payload.error
      )
    }

    return {
      data: payload.data,
      headers: response.headers,
    }
  }
}

export const apiClient = new ApiClient()
