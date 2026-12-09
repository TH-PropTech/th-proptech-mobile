import { describe, expect, it } from 'vitest'
import appConfig, { createExpoConfig } from './app.config.js'

describe('Expo SmartCA app config', () => {
  it('registers the local plugin with the validated public client ID', () => {
    const result = createExpoConfig(
      { config: { name: 'TH PropTech', plugins: ['expo-router'] } },
      {
        EXPO_PUBLIC_SMARTCA_CLIENT_ID: '4355-client.apps.smartcaapi.com',
        EXPO_PUBLIC_SMARTCA_ENV: 'DEMO',
      }
    )

    expect(result.plugins).toContain('expo-router')
    expect(result.plugins).toContainEqual([
      './plugins/with-vnpt-smartca',
      {
        clientId: '4355-client.apps.smartcaapi.com',
        environment: 'DEMO',
      },
    ])
  })

  it.each([
    [{ EXPO_PUBLIC_SMARTCA_ENV: 'DEMO' }, 'SMARTCA_CLIENT_ID_MISSING'],
    [
      {
        EXPO_PUBLIC_SMARTCA_CLIENT_ID: 'client-id',
        EXPO_PUBLIC_SMARTCA_ENV: 'STAGING',
      },
      'SMARTCA_ENV_INVALID',
    ],
  ])('rejects invalid native build configuration', (environment, error) => {
    expect(() => createExpoConfig({ config: {} }, environment)).toThrow(error)
  })

  it('reads without SmartCA variables locally, for eas-cli before it loads EAS variables', () => {
    const result = createExpoConfig({ config: {} }, {})

    expect(result.android.package).toBe('vn.thproptech.mobile')
  })

  it('still rejects missing SmartCA variables on the EAS build worker', () => {
    expect(() =>
      createExpoConfig({ config: {} }, { EAS_BUILD: 'true' })
    ).toThrow('SMARTCA_CLIENT_ID_MISSING')
  })

  describe('google-services.json', () => {
    const base = {
      EXPO_PUBLIC_SMARTCA_CLIENT_ID: 'client-id',
      EXPO_PUBLIC_SMARTCA_ENV: 'DEMO',
    }

    it('uses the EAS file secret path when GOOGLE_SERVICES_JSON is set', () => {
      const result = createExpoConfig(
        { config: {} },
        { ...base, GOOGLE_SERVICES_JSON: '/eas/build/google-services.json' }
      )

      expect(result.android.googleServicesFile).toBe(
        '/eas/build/google-services.json'
      )
      expect(result.android.package).toBe('vn.thproptech.mobile')
    })

    it('keeps the local file path when the variable is absent or blank', () => {
      for (const value of [undefined, '', '   ']) {
        const result = createExpoConfig(
          { config: {} },
          { ...base, GOOGLE_SERVICES_JSON: value }
        )

        expect(result.android.googleServicesFile).toBe('./google-services.json')
      }
    })
  })

  it('exports a standard Expo config factory', () => {
    expect(typeof appConfig).toBe('function')
  })
})
