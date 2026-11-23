import { describe, expect, it, vi } from 'vitest'

import { isMapAvailable } from './map-availability'

vi.mock('expo-constants', () => ({ default: { expoConfig: {} } }))
vi.mock('react-native', () => ({ Platform: { OS: 'android' } }))

describe('isMapAvailable', () => {
  it('hides the map on Android builds without a Google Maps key', () => {
    expect(isMapAvailable('android', undefined)).toBe(false)
    expect(
      isMapAvailable('android', { config: { googleMaps: { apiKey: ' ' } } })
    ).toBe(false)
  })

  it('shows the map on Android with a key and on iOS', () => {
    expect(
      isMapAvailable('android', { config: { googleMaps: { apiKey: 'k' } } })
    ).toBe(true)
    expect(isMapAvailable('ios', undefined)).toBe(true)
  })
})
