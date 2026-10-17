import type { MobileFloorplanConfig } from './floorplan-config'

export const MOBILE_FLOORPLAN_MESSAGE_VERSION = 1 as const

export type MobileFloorplanFrameMessage =
  | { version: 1; type: 'FLOORPLAN_READY' }
  | { version: 1; type: 'FLOORPLAN_ROOM_SELECTED'; payload: { roomId: string } }
  | { version: 1; type: 'FLOORPLAN_ERROR'; payload: { code: string } }
  | {
      version: 1
      type: 'FLOORPLAN_DESIGN_SELECTED'
      payload: { designId: string }
    }

export function createMobileFloorplanInit(config: MobileFloorplanConfig): {
  version: 1
  type: 'FLOORPLAN_INIT'
  payload: MobileFloorplanConfig
} {
  return { version: 1, type: 'FLOORPLAN_INIT', payload: config }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object'
}

export function parseMobileFloorplanMessage(
  value: unknown
): MobileFloorplanFrameMessage | null {
  let candidate: unknown = value
  if (typeof value === 'string') {
    try {
      candidate = JSON.parse(value) as unknown
    } catch {
      return null
    }
  }
  if (
    !isRecord(candidate) ||
    candidate.version !== MOBILE_FLOORPLAN_MESSAGE_VERSION
  )
    return null
  if (candidate.type === 'FLOORPLAN_READY')
    return { version: 1, type: candidate.type }
  if (
    candidate.type === 'FLOORPLAN_ROOM_SELECTED' &&
    isRecord(candidate.payload)
  ) {
    if (
      typeof candidate.payload.roomId !== 'string' ||
      !candidate.payload.roomId
    )
      return null
    return {
      version: 1,
      type: candidate.type,
      payload: { roomId: candidate.payload.roomId },
    }
  }
  if (
    candidate.type === 'FLOORPLAN_DESIGN_SELECTED' &&
    isRecord(candidate.payload)
  ) {
    if (
      typeof candidate.payload.designId !== 'string' ||
      !candidate.payload.designId
    )
      return null
    return {
      version: 1,
      type: candidate.type,
      payload: { designId: candidate.payload.designId },
    }
  }
  if (candidate.type === 'FLOORPLAN_ERROR' && isRecord(candidate.payload)) {
    if (typeof candidate.payload.code !== 'string' || !candidate.payload.code)
      return null
    return {
      version: 1,
      type: candidate.type,
      payload: { code: candidate.payload.code },
    }
  }
  return null
}
