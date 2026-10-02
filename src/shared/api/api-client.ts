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
  (devIp ? `http://${devIp}:3001/api/v1` : null) ||
  process.env.EXPO_PUBLIC_API_URL ||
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

export function setAuthToken(token: string | null): void {
  authToken = token
  if (token) {
    SecureStore.setItemAsync('accessToken', token).catch(() => {})
  } else {
    SecureStore.deleteItemAsync('accessToken').catch(() => {})
  }
}

export function getAuthToken(): string | null {
  return authToken
}

export function setRefreshToken(token: string | null): void {
  refreshToken = token
  if (token) {
    SecureStore.setItemAsync('refreshToken', token).catch(() => {})
  } else {
    SecureStore.deleteItemAsync('refreshToken').catch(() => {})
  }
}

export function getRefreshToken(): string | null {
  return refreshToken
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

export class ApiClient {
  private readonly baseUrl: string

  constructor(baseUrl: string = DEFAULT_API_URL) {
    this.baseUrl = baseUrl
  }

  async get<TData>(path: string, options: RequestOptions = {}): Promise<TData> {
    return this.request<TData>(path, { ...options, method: 'GET' })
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
    const token = getAuthToken()
    const normalizedBase = this.baseUrl.endsWith('/')
      ? this.baseUrl
      : `${this.baseUrl}/`
    const normalizedPath = path.startsWith('/') ? path.slice(1) : path
    const controller = new AbortController()
    const timeoutId = setTimeout(() => controller.abort(), 15000)
    try {
      const response = await fetch(`${normalizedBase}${normalizedPath}`, {
        headers: {
          Accept:
            'application/pdf, application/vnd.openxmlformats-officedocument.wordprocessingml.document',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        signal: controller.signal,
      })
      if (!response.ok) {
        throw new ApiClientError(
          'Không tải được tài liệu bảo vệ',
          response.status,
          null
        )
      }
      return response.blob()
    } finally {
      clearTimeout(timeoutId)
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
    const { body, timeoutMs = 15000, ...requestInit } = options
    const token = getAuthToken()
    const headers = new Headers(options.headers)

    headers.set('Accept', 'application/json')

    if (body !== undefined && !(body instanceof FormData)) {
      headers.set('Content-Type', 'application/json')
    }

    if (token) {
      headers.set('Authorization', `Bearer ${token}`)
    }

    const controller = new AbortController()
    const timeoutId = setTimeout(() => controller.abort(), timeoutMs)

    const init: RequestInit = {
      ...requestInit,
      headers,
      signal: controller.signal,
    }

    if (body !== undefined) {
      if (body instanceof FormData) {
        init.body = body as unknown as BodyInit
      } else {
        init.body = JSON.stringify(body)
      }
    }

    const normalizedBase = this.baseUrl.endsWith('/')
      ? this.baseUrl
      : `${this.baseUrl}/`
    const normalizedPath = path.startsWith('/') ? path.slice(1) : path
    const url = `${normalizedBase}${normalizedPath}`

    let response: Response
    try {
      response = await fetch(url, init)
    } catch (err: unknown) {
      if (err instanceof Error && err.name === 'AbortError') {
        throw new Error('Kết nối tới máy chủ quá hạn (Timeout)')
      }
      throw err
    } finally {
      clearTimeout(timeoutId)
    }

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
      return JSON.parse(raw) as ApiResponse<TData>
    }

    let payload = await readPayload(response)

    // Auto-refresh token on 401 unauthorized
    if (response.status === 401 && !path.includes('/auth/refresh')) {
      const activeRefreshToken = getRefreshToken()
      if (activeRefreshToken) {
        try {
          if (!refreshTokenPromise) {
            refreshTokenPromise =
              (async (): Promise<RefreshResponseData | null> => {
                const refreshRes = await fetch(
                  `${normalizedBase}auth/refresh`,
                  {
                    method: 'POST',
                    headers: {
                      Accept: 'application/json',
                      'Content-Type': 'application/json',
                    },
                    body: JSON.stringify({ refreshToken: activeRefreshToken }),
                  }
                )
                if (refreshRes.ok) {
                  const refreshText = await refreshRes.text()
                  const refreshPayload = refreshText.trim()
                    ? (JSON.parse(
                        refreshText
                      ) as ApiResponse<RefreshResponseData>)
                    : null
                  if (refreshPayload?.success && refreshPayload.data) {
                    const data = refreshPayload.data
                    setAuthToken(data.accessToken)
                    setRefreshToken(data.refreshToken)
                    return data
                  }
                }
                // Clear session if refresh failed
                setAuthToken(null)
                setRefreshToken(null)
                return null
              })()
          }

          const newTokens = await refreshTokenPromise
          refreshTokenPromise = null

          if (newTokens && newTokens.accessToken) {
            const newHeaders = new Headers(init.headers)
            newHeaders.set('Authorization', `Bearer ${newTokens.accessToken}`)
            init.headers = newHeaders
            response = await fetch(url, init)
            payload = await readPayload(response)
          }
        } catch (error) {
          globalThis.console.warn('Token refresh failed:', error)
          refreshTokenPromise = null
        }
      }
    }

    if (!response.ok || !payload.success) {
      throw new ApiClientError(
        payload.error?.message ?? 'API request failed',
        response.status,
        payload.error
      )
    }

    return payload.data
  }
}

export const apiClient = new ApiClient()
