import { Platform } from 'react-native'
import type { ApiErrorBody, ApiResponse } from './api-response'

const DEFAULT_API_URL =
  process.env.EXPO_PUBLIC_API_URL ||
  (Platform.select({
    android: 'http://10.0.2.2:3001/api/v1',
    ios: 'http://localhost:3001/api/v1',
    default: 'http://localhost:3001/api/v1',
  }) as string)

let authToken: string | null = null
let refreshToken: string | null = null

export function setAuthToken(token: string | null): void {
  authToken = token
}

export function getAuthToken(): string | null {
  return authToken
}

export function setRefreshToken(token: string | null): void {
  refreshToken = token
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

  async post<TData>(path: string, body: unknown): Promise<TData> {
    return this.request<TData>(path, { method: 'POST', body })
  }

  async patch<TData>(path: string, body: unknown): Promise<TData> {
    return this.request<TData>(path, { method: 'PATCH', body })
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
    const { body, ...requestInit } = options
    const token = getAuthToken()
    const headers = new Headers(options.headers)

    headers.set('Accept', 'application/json')

    if (body !== undefined) {
      headers.set('Content-Type', 'application/json')
    }

    if (token) {
      headers.set('Authorization', `Bearer ${token}`)
    }

    const init: RequestInit = {
      ...requestInit,
      headers,
    }

    if (body !== undefined) {
      init.body = JSON.stringify(body)
    }

    const normalizedBase = this.baseUrl.endsWith('/')
      ? this.baseUrl
      : `${this.baseUrl}/`
    const normalizedPath = path.startsWith('/') ? path.slice(1) : path
    const url = `${normalizedBase}${normalizedPath}`

    let response = await fetch(url, init)
    let payload = (await response.json()) as ApiResponse<TData>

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
                  const refreshPayload = await refreshRes.json()
                  if (refreshPayload.success && refreshPayload.data) {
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
            payload = (await response.json()) as ApiResponse<TData>
          }
        } catch {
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
