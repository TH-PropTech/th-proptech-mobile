import { describe, expect, it } from 'vitest'
import { APARTMENT_FLOORPLAN_HTML } from './apartment-floorplan-html'

describe('mobile apartment floorplan bundle', () => {
  it('contains the native bridge and versioned viewer handshake', () => {
    expect(APARTMENT_FLOORPLAN_HTML).toContain('ReactNativeWebView')
    expect(APARTMENT_FLOORPLAN_HTML).toContain('FLOORPLAN_READY')
    expect(APARTMENT_FLOORPLAN_HTML).toContain('FLOORPLAN_INIT')
    expect(APARTMENT_FLOORPLAN_HTML).toContain('FLOORPLAN_DESIGN_SELECTED')
  })

  it('does not widen the embedded viewer navigation allowlist', () => {
    expect(APARTMENT_FLOORPLAN_HTML).not.toContain(
      "window.parent.postMessage(message, '*')"
    )
  })

  it('is fully self-contained so it works offline inside the WebView', () => {
    expect(APARTMENT_FLOORPLAN_HTML).not.toMatch(/<script[^>]+src=/)
    expect(APARTMENT_FLOORPLAN_HTML).not.toMatch(
      /<link[^>]+rel="stylesheet"[^>]*href=/
    )
    expect(APARTMENT_FLOORPLAN_HTML).not.toContain('cdnjs.cloudflare.com')
    expect(APARTMENT_FLOORPLAN_HTML).not.toContain('cdn.jsdelivr.net')
    expect(APARTMENT_FLOORPLAN_HTML).toContain('<script type="module">')
    expect(APARTMENT_FLOORPLAN_HTML).toContain('<style>')
  })

  it('ships the apartment layouts and design themes', () => {
    for (const label of [
      'Hiện đại',
      'Bắc Âu',
      'Ấm cúng',
      'Sang trọng',
      'Công nghiệp',
    ]) {
      expect(APARTMENT_FLOORPLAN_HTML).toContain(label)
    }
    expect(APARTMENT_FLOORPLAN_HTML).toContain('Phòng ngủ chính')
    expect(APARTMENT_FLOORPLAN_HTML).toContain('Căn hộ studio')
  })
})

describe('room label escaping', () => {
  it('escapes the room name before writing innerHTML', () => {
    // tên hàm escape bị minify đổi theo mỗi lần build nên so khớp theo dạng, không theo tên
    expect(APARTMENT_FLOORPLAN_HTML).toMatch(
      /<b>\$\{[\w$]+\([\w$]+\.name\)\}<\/b>/
    )
    expect(APARTMENT_FLOORPLAN_HTML).not.toMatch(/<b>\$\{[\w$]+\.name\}<\/b>/)
  })
})
