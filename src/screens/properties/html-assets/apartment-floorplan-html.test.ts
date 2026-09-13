import { describe, expect, it } from 'vitest'
import { APARTMENT_FLOORPLAN_HTML } from './apartment-floorplan-html'

describe('mobile apartment floorplan bundle', () => {
  it('contains the native bridge and versioned viewer handshake', () => {
    expect(APARTMENT_FLOORPLAN_HTML).toContain('ReactNativeWebView.postMessage')
    expect(APARTMENT_FLOORPLAN_HTML).toContain('FLOORPLAN_READY')
    expect(APARTMENT_FLOORPLAN_HTML).toContain('FLOORPLAN_INIT')
  })

  it('does not widen the embedded viewer navigation allowlist', () => {
    expect(APARTMENT_FLOORPLAN_HTML).not.toContain(
      "window.parent.postMessage(message, '*')"
    )
  })

  it('inlines every renderer script including walk mode', () => {
    expect(APARTMENT_FLOORPLAN_HTML).not.toMatch(/<script src="\.\//)
    expect(APARTMENT_FLOORPLAN_HTML).toContain('window.FloorplanGeometry')
    expect(APARTMENT_FLOORPLAN_HTML).toContain('window.FloorplanWalkNavigation')
    expect(APARTMENT_FLOORPLAN_HTML).toContain('window.FloorplanWalk =')
    expect(APARTMENT_FLOORPLAN_HTML).toContain('id="walk-button"')
  })

  it('includes the glare-reduced circulation palette and lighting', () => {
    expect(APARTMENT_FLOORPLAN_HTML).toContain(
      'floor: new L({ color: 0xcdbba9 })'
    )
    expect(APARTMENT_FLOORPLAN_HTML).toContain(
      'ambient: { color: 0xfff8ef, intensity: 0.85 }'
    )
  })
})
