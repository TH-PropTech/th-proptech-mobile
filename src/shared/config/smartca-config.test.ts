import { describe, expect, it } from 'vitest'
import { readSmartCaMobileConfig } from './smartca-config'

describe('SmartCA mobile config', () => {
  it('accepts a public Client ID and known environment', () => {
    expect(
      readSmartCaMobileConfig({
        EXPO_PUBLIC_SMARTCA_CLIENT_ID: '4355-demo.apps.smartcaapi.com',
        EXPO_PUBLIC_SMARTCA_ENV: 'DEMO',
      })
    ).toEqual({
      clientId: '4355-demo.apps.smartcaapi.com',
      environment: 'DEMO',
    })
  })

  it.each([
    [{ EXPO_PUBLIC_SMARTCA_ENV: 'DEMO' }, 'SMARTCA_CLIENT_ID_MISSING'],
    [
      {
        EXPO_PUBLIC_SMARTCA_CLIENT_ID: 'client',
        EXPO_PUBLIC_SMARTCA_ENV: 'staging',
      },
      'SMARTCA_ENV_INVALID',
    ],
  ])('rejects missing or invalid configuration', (source, code) => {
    expect(() => readSmartCaMobileConfig(source)).toThrow(code)
  })
})
