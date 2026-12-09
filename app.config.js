const staticConfig = require('./app.json')

const SMARTCA_PLUGIN = './plugins/with-vnpt-smartca'
const SMARTCA_ENVIRONMENTS = new Set(['DEMO', 'PRODUCTION'])

function createExpoConfig({ config }, environment) {
  const baseConfig = {
    ...staticConfig.expo,
    ...config,
  }

  const clientId = environment.EXPO_PUBLIC_SMARTCA_CLIENT_ID?.trim()
  const smartCaEnvironment = environment.EXPO_PUBLIC_SMARTCA_ENV?.trim()

  // eas-cli reads this config locally before it loads the EAS variables; the
  // build worker (EAS_BUILD=true) still gets the strict checks below.
  if (!clientId && !smartCaEnvironment && environment.EAS_BUILD !== 'true') {
    return baseConfig
  }

  if (!clientId) throw new Error('SMARTCA_CLIENT_ID_MISSING')
  if (!smartCaEnvironment || !SMARTCA_ENVIRONMENTS.has(smartCaEnvironment)) {
    throw new Error('SMARTCA_ENV_INVALID')
  }
  const plugins = (baseConfig.plugins ?? []).filter(plugin => {
    const pluginName = Array.isArray(plugin) ? plugin[0] : plugin
    return pluginName !== SMARTCA_PLUGIN
  })

  // google-services.json is gitignored, so EAS Build receives it as a file
  // secret whose env var holds the path on the build machine.
  const googleServicesFile = environment.GOOGLE_SERVICES_JSON?.trim()

  return {
    ...baseConfig,
    android: {
      ...baseConfig.android,
      ...(googleServicesFile && { googleServicesFile }),
    },
    plugins: [
      ...plugins,
      [
        SMARTCA_PLUGIN,
        {
          clientId,
          environment: smartCaEnvironment,
        },
      ],
    ],
  }
}

module.exports = input => createExpoConfig(input, process.env)
module.exports.createExpoConfig = createExpoConfig
