import { describe, expect, it } from 'vitest'
import {
  createMobileFloorplanInit,
  parseMobileFloorplanMessage,
} from './floorplan-messages'

describe('mobile apartment floorplan messages', () => {
  it('creates a native WebView init message', () => {
    const config = {
      version: 1 as const,
      apartmentId: 'apt-1',
      bedrooms: 2,
      bathrooms: 1,
      areaM2: 70,
      furnishing: 'partial' as const,
    }

    expect(createMobileFloorplanInit(config)).toEqual({
      version: 1,
      type: 'FLOORPLAN_INIT',
      payload: config,
    })
  })

  it('rejects unknown or malformed native messages', () => {
    expect(
      parseMobileFloorplanMessage(
        JSON.stringify({ version: 1, type: 'FLOORPLAN_READY' })
      )
    ).toEqual({ version: 1, type: 'FLOORPLAN_READY' })
    expect(
      parseMobileFloorplanMessage({
        version: 1,
        type: 'FLOORPLAN_ROOM_SELECTED',
      })
    ).toBeNull()
    expect(
      parseMobileFloorplanMessage({ version: 1, type: 'EXECUTE_SCRIPT' })
    ).toBeNull()
    expect(
      parseMobileFloorplanMessage({
        version: 1,
        type: 'FLOORPLAN_ROOM_SELECTED',
        payload: { roomId: 'bedroom-1' },
      })
    ).toEqual({
      version: 1,
      type: 'FLOORPLAN_ROOM_SELECTED',
      payload: { roomId: 'bedroom-1' },
    })
    expect(
      parseMobileFloorplanMessage({
        version: 1,
        type: 'FLOORPLAN_ERROR',
        payload: { code: 'WEBGL_INIT_FAILED' },
      })
    ).toEqual({
      version: 1,
      type: 'FLOORPLAN_ERROR',
      payload: { code: 'WEBGL_INIT_FAILED' },
    })
    expect(parseMobileFloorplanMessage('{not-json')).toBeNull()
  })
})
