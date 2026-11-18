import { env } from '@/shared/config/env'

interface WebUrlSources {
  webUrl?: string
  apiUrl?: string
}

function stripTrailingSlash(value: string): string {
  return value.replace(/\/+$/, '')
}

/** `https://api.x.store/api/v1` -> `https://www.x.store`; khác dạng `api.` thì không đoán. */
function deriveWebOrigin(apiUrl: string): string | null {
  try {
    const parsed = new URL(apiUrl)
    if (!parsed.hostname.startsWith('api.')) return null
    return `${parsed.protocol}//www.${parsed.hostname.slice(4)}`
  } catch {
    return null
  }
}

/**
 * Backend trả đường dẫn tương đối của web (ví dụ `/terms`). Ghép với địa chỉ
 * website; trả `null` khi không xác định được để UI báo lỗi thay vì mở link hỏng.
 */
export function resolveWebUrl(
  url: string,
  sources: WebUrlSources = { webUrl: env.webUrl, apiUrl: env.apiUrl }
): string | null {
  if (/^https?:\/\//i.test(url)) return url
  if (!url.startsWith('/')) return null
  const configured = sources.webUrl?.trim()
  const base = configured
    ? stripTrailingSlash(configured)
    : sources.apiUrl
      ? deriveWebOrigin(sources.apiUrl)
      : null
  return base ? `${base}${url}` : null
}
