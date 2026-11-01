export const DEFAULT_360_IMAGES = [
  'https://thproptech-bucket.s3.ap-southeast-1.amazonaws.com/seed/khach360_qchdyn.png',
  'https://thproptech-bucket.s3.ap-southeast-1.amazonaws.com/seed/ngu360_blmllu.png',
  'https://thproptech-bucket.s3.ap-southeast-1.amazonaws.com/seed/wc360_trstwe.png',
  'https://thproptech-bucket.s3.ap-southeast-1.amazonaws.com/seed/bep360_ehr4pr.png',
  'https://thproptech-bucket.s3.ap-southeast-1.amazonaws.com/seed/bancong360_hq44xx.png',
]

const ALLOWED_IMAGE_HOSTS = [
  'thproptech-bucket.s3.ap-southeast-1.amazonaws.com',
]

/** Keep only https URLs on known image hosts. */
export function filterAllowedImageUrls(urls: unknown[]): string[] {
  return urls.filter((u): u is string => {
    if (typeof u !== 'string') return false
    try {
      const url = new URL(u.trim())
      return (
        url.protocol === 'https:' && ALLOWED_IMAGE_HOSTS.includes(url.hostname)
      )
    } catch {
      return false
    }
  })
}

const SCRIPT_UNSAFE_CODE_POINTS: Record<number, string> = {
  0x3c: '\\u003c', // <
  0x3e: '\\u003e', // >
  0x26: '\\u0026', // &
  0x2028: '\\u2028', // line separator
  0x2029: '\\u2029', // paragraph separator
}

/** JSON.stringify output made safe to inline inside a <script> element. */
export function safeJsonForScript(value: unknown): string {
  const json = JSON.stringify(value)
  let out = ''
  for (const char of json) {
    const replacement = SCRIPT_UNSAFE_CODE_POINTS[char.codePointAt(0) ?? -1]
    out += replacement ?? char
  }
  return out
}

/** Parse the images360 route param into a raw candidate list. */
export function parseImages360Param(param: unknown): string[] {
  try {
    if (Array.isArray(param)) return param.filter(Boolean)
    if (typeof param !== 'string') return []
    const raw = param.trim()
    if (raw.startsWith('[')) {
      const parsed = JSON.parse(raw) as unknown
      return Array.isArray(parsed) ? (parsed as string[]) : []
    }
    if (raw.includes(',')) {
      return raw
        .split(',')
        .map(s => s.trim())
        .filter(Boolean)
    }
    if (raw.startsWith('http')) return [raw]
  } catch {
    return []
  }
  return []
}

export function resolveImages360(param: unknown): string[] {
  const list = filterAllowedImageUrls(parseImages360Param(param))
  return list.length > 0 ? list : DEFAULT_360_IMAGES
}
