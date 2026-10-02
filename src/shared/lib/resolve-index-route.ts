export interface ResolveIndexRouteInput {
  initializing: boolean
  authenticated: boolean
}

export type IndexRouteTarget = '/(tabs)' | '/(auth)/login' | null

/**
 * Quyết định nơi điều hướng từ màn hình gốc. Trả `null` khi phiên đăng nhập
 * còn đang được khôi phục, để route chỉ hiển thị loading thay vì redirect.
 */
export function resolveIndexRoute({
  initializing,
  authenticated,
}: ResolveIndexRouteInput): IndexRouteTarget {
  if (initializing) return null
  return authenticated ? '/(tabs)' : '/(auth)/login'
}
