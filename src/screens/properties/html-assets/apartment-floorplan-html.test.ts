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
})
