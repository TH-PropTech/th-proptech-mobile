import { useEffect, useState } from 'react'

// Public API (v2): 34 provinces/cities since 1/7/2025, wards sit directly under the province.
const PROVINCES_API_BASE = 'https://provinces.open-api.vn/api/v2'

export interface Place {
  name: string
  code: number
}

let provincesCache: Place[] | null = null
let provincesRequest: Promise<Place[]> | null = null
const wardsCache = new Map<number, Place[]>()

function byName(a: Place, b: Place): number {
  return a.name.localeCompare(b.name, 'vi')
}

async function requestProvinces(): Promise<Place[]> {
  const response = await fetch(`${PROVINCES_API_BASE}/p/`)
  if (!response.ok)
    throw new Error(`Failed to fetch provinces: ${response.status}`)
  const data = (await response.json()) as Place[]
  provincesCache = data.map(({ name, code }) => ({ name, code })).sort(byName)
  return provincesCache
}

/** One in-flight request is shared, so several fields mounting together fetch the list once. */
export function fetchProvinces(): Promise<Place[]> {
  if (provincesCache) return Promise.resolve(provincesCache)
  provincesRequest ??= requestProvinces().catch((error: unknown) => {
    provincesRequest = null
    throw error
  })
  return provincesRequest
}

export async function fetchWards(provinceCode: number): Promise<Place[]> {
  const cached = wardsCache.get(provinceCode)
  if (cached) return cached
  const response = await fetch(
    `${PROVINCES_API_BASE}/p/${provinceCode}?depth=2`
  )
  if (!response.ok) throw new Error(`Failed to fetch wards: ${response.status}`)
  const data = (await response.json()) as { wards?: Place[] }
  const wards = (data.wards ?? [])
    .map(({ name, code }) => ({ name, code }))
    .sort(byName)
  wardsCache.set(provinceCode, wards)
  return wards
}

/** Provinces always, and the wards of `provinceCode` once one is chosen. Failures leave empty lists. */
export function useVietnamLocations(provinceCode: number | null): {
  provinces: Place[]
  wards: Place[]
  isLoadingProvinces: boolean
  isLoadingWards: boolean
} {
  const [provinces, setProvinces] = useState<Place[]>([])
  const [wards, setWards] = useState<Place[]>([])
  const [isLoadingProvinces, setIsLoadingProvinces] = useState(true)
  const [isLoadingWards, setIsLoadingWards] = useState(false)

  useEffect(() => {
    let active = true
    fetchProvinces()
      .then(data => {
        if (active) setProvinces(data)
      })
      .catch(() => undefined)
      .finally(() => {
        if (active) setIsLoadingProvinces(false)
      })
    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    let active = true
    if (provinceCode === null) {
      setWards([])
      return () => {
        active = false
      }
    }
    setIsLoadingWards(true)
    fetchWards(provinceCode)
      .then(data => {
        if (active) setWards(data)
      })
      .catch(() => {
        if (active) setWards([])
      })
      .finally(() => {
        if (active) setIsLoadingWards(false)
      })
    return () => {
      active = false
    }
  }, [provinceCode])

  return { provinces, wards, isLoadingProvinces, isLoadingWards }
}
