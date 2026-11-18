import { describe, expect, it } from 'vitest'
import { resolveWebUrl } from './web-url'

describe('resolveWebUrl', () => {
  it('keeps an absolute url', () => {
    expect(resolveWebUrl('https://example.test/terms/v3', {})).toBe(
      'https://example.test/terms/v3'
    )
  })

  it('joins a relative path with the configured web url', () => {
    expect(
      resolveWebUrl('/terms', { webUrl: 'https://www.th-proptech.store/' })
    ).toBe('https://www.th-proptech.store/terms')
  })

  it('derives the web origin from an api.* url when no web url is set', () => {
    expect(
      resolveWebUrl('/terms', {
        apiUrl: 'https://api.th-proptech.store/api/v1',
      })
    ).toBe('https://www.th-proptech.store/terms')
  })

  it('does not guess for a local api url', () => {
    expect(
      resolveWebUrl('/terms', { apiUrl: 'http://10.0.2.2:3001/api/v1' })
    ).toBeNull()
  })

  it('rejects a path that is neither absolute nor rooted', () => {
    expect(resolveWebUrl('terms', { webUrl: 'https://x.test' })).toBeNull()
  })
})
