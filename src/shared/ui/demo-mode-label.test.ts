import { describe, expect, it } from 'vitest'
import { DEMO_MODE_LABEL } from './demo-mode-label'

describe('demo mode label', () => {
  it('uses the explicit label for mock journeys and profile tabs', () => {
    expect(DEMO_MODE_LABEL).toBe('Chế độ demo')
  })
})
