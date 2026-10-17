import { describe, expect, it } from 'vitest'
import {
  MAX_LAYOUT_EXTRAS,
  MAX_LAYOUT_ITEMS,
  normalizeFloorplanDesigns,
  normalizeFloorplanLayout,
} from './floorplan-design'
import {
  normalizeMobileFloorplanConfig,
  toMobileFloorplanConfig,
} from './floorplan-config'

describe('mobile floorplan layout', () => {
  it('keeps a valid saved layout so the viewer can render it read-only', () => {
    const layout = normalizeFloorplanLayout({
      items: { 'sofa-1': { x: 1.23456, z: 2, rot: Math.PI * 3, hidden: true } },
      extras: [{ id: 'extra-1', kind: 'chair', x: 2, z: 3, rot: 0 }],
    })

    expect(layout).toEqual({
      items: { 'sofa-1': { x: 1.235, z: 2, rot: 3.1416, hidden: true } },
      extras: [{ id: 'extra-1', kind: 'chair', x: 2, z: 3, rot: 0 }],
    })
  })

  it('rejects malformed entries instead of passing them to the viewer', () => {
    const layout = normalizeFloorplanLayout({
      items: { 'bad id': { x: 1 }, 'bed-1': { x: '2' }, 'tv-1': { x: 99 } },
      extras: [
        { id: 'e1', kind: 'hoverboard', x: 1, z: 1, rot: 0 },
        { id: 'e2', kind: 'chair', x: null, z: 1, rot: 0 },
        { id: 'e3', kind: 'chair', x: 1, z: 1, rot: 0 },
        { id: 'e3', kind: 'sofa', x: 2, z: 2, rot: 0 },
      ],
    })

    expect(layout.items).toEqual({})
    expect(layout.extras.map(extra => extra.id)).toEqual(['e3'])
  })

  it('caps the layout at the contract limits', () => {
    const items = Object.fromEntries(
      Array.from({ length: 150 }, (_, index) => [`chair-${index}`, { x: 1 }])
    )
    const extras = Array.from({ length: 80 }, (_, index) => ({
      id: `extra-${index}`,
      kind: 'chair',
      x: 1,
      z: 1,
      rot: 0,
    }))
    const layout = normalizeFloorplanLayout({ items, extras })

    expect(Object.keys(layout.items)).toHaveLength(MAX_LAYOUT_ITEMS)
    expect(layout.extras).toHaveLength(MAX_LAYOUT_EXTRAS)
  })

  it('keeps the layout inside normalized designs and drops broken designs', () => {
    const designs = normalizeFloorplanDesigns([
      { id: 'a', name: 'A', layout: { items: { 'sofa-1': { x: 3, z: 4 } } } },
      { id: '', name: 'bad' },
    ])

    expect(designs).toHaveLength(1)
    expect(designs[0]?.layout.items['sofa-1']).toEqual({ x: 3, z: 4 })
  })
})

describe('mobile floorplan config stays read-only', () => {
  const property = {
    id: 'apt-1',
    bedrooms: 2,
    bathrooms: 1,
    area: 70,
    furniture: 'Đầy đủ nội thất',
  }

  it('never carries an editable flag, even when one is supplied', () => {
    const fromInput = normalizeMobileFloorplanConfig({
      apartmentId: 'apt-1',
      bedrooms: 2,
      bathrooms: 1,
      areaM2: 70,
      furnishing: 'full',
      editable: true,
    })
    const fromProperty = toMobileFloorplanConfig(property, [])

    expect(fromInput).not.toHaveProperty('editable')
    expect(fromProperty).not.toHaveProperty('editable')
  })

  it('forwards the saved layout of each design in the init config', () => {
    const designs = normalizeFloorplanDesigns([
      { id: 'a', name: 'A', layout: { items: { 'bed-1': { hidden: true } } } },
    ])
    const config = toMobileFloorplanConfig(property, designs)

    expect(config?.designs?.[0]?.layout.items['bed-1']).toEqual({
      hidden: true,
    })
  })
})
