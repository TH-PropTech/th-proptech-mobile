export type SmartCaEnvironment = 'DEMO' | 'PRODUCTION'
export interface SmartCaMobileConfig {
  clientId: string
  environment: SmartCaEnvironment
}

type SmartCaConfigSource = Readonly<Record<string, string | undefined>>

export function readSmartCaMobileConfig(
  source: SmartCaConfigSource = process.env
): SmartCaMobileConfig {
  const clientId = source.EXPO_PUBLIC_SMARTCA_CLIENT_ID?.trim()
  if (!clientId) throw new Error('SMARTCA_CLIENT_ID_MISSING')

  const environment = source.EXPO_PUBLIC_SMARTCA_ENV?.trim().toUpperCase()
  if (environment !== 'DEMO' && environment !== 'PRODUCTION') {
    throw new Error('SMARTCA_ENV_INVALID')
  }
  return { clientId, environment }
}
