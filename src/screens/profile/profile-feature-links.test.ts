import { describe, expect, it } from 'vitest'
import { PROFILE_FEATURE_LINKS } from './profile-feature-links'

describe('PROFILE_FEATURE_LINKS', () => {
  it('exposes one reachable route for every F01-F04 feature', () => {
    expect(PROFILE_FEATURE_LINKS.map(link => link.href)).toEqual([
      '/properties/favorites',
      '/profile/saved-searches',
      '/profile/safety-reports',
      '/profile/support-tickets',
    ])
  })
})
