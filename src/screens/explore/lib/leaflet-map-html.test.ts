import { describe, expect, it } from 'vitest'
import {
  buildLeafletMapHtml,
  parseLeafletMapMessage,
  toScriptJson,
} from './leaflet-map-html'

describe('buildLeafletMapHtml', () => {
  it('uses OpenStreetMap-based tiles with attribution and no API key', () => {
    const html = buildLeafletMapHtml({
      center: { latitude: 10.77, longitude: 106.7 },
      markers: [],
    })
    expect(html).toContain('basemaps.cartocdn.com')
    expect(html).not.toContain('tile.openstreetmap.org')
    expect(html).toContain('OpenStreetMap contributors')
    expect(html).toContain('nominatim.openstreetmap.org')
    expect(html).not.toMatch(/key=/i)
  })

  it('embeds listing data without letting it close the script tag', () => {
    const html = buildLeafletMapHtml({
      center: { latitude: 10.77, longitude: 106.7 },
      markers: [
        { id: 'a1', label: '</script><b>', query: '123 Bình Tây, HCM' },
      ],
    })
    expect(html).not.toContain('</script><b>')
    expect(html).toContain('\\u003c/script>\\u003cb>')
  })
})

describe('toScriptJson', () => {
  it('escapes angle brackets and line separators', () => {
    expect(toScriptJson({ a: '<x>\u2028' })).toBe('{"a":"\\u003cx>\\u2028"}')
  })
})

describe('parseLeafletMapMessage', () => {
  it('accepts select, ready, tile_error, and error messages and rejects anything else', () => {
    expect(parseLeafletMapMessage('{"type":"select","id":"p1"}')).toEqual({
      type: 'select',
      id: 'p1',
    })
    expect(parseLeafletMapMessage('{"type":"ready"}')).toEqual({
      type: 'ready',
    })
    expect(parseLeafletMapMessage('{"type":"tile_error"}')).toEqual({
      type: 'tile_error',
    })
    expect(
      parseLeafletMapMessage('{"type":"error","reason":"leaflet_unavailable"}')
    ).toEqual({
      type: 'error',
      reason: 'leaflet_unavailable',
    })
    expect(parseLeafletMapMessage('{"type":"other"}')).toBeNull()
    expect(parseLeafletMapMessage('not json')).toBeNull()
  })
})
