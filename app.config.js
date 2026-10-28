const staticConfig = require('./app.json')

const SMARTCA_PLUGIN = './plugins/with-vnpt-smartca'
const SMARTCA_ENVIRONMENTS = new Set(['DEMO', 'PRODUCTION'])

function createExpoConfig({ config }, environment) {
  const clientId = environment.EXPO_PUBLIC_SMARTCA_CLIENT_ID?.trim()
  if (!clientId) throw new Error('SMARTCA_CLIENT_ID_MISSING')

  const smartCaEnvironment = environment.EXPO_PUBLIC_SMARTCA_ENV?.trim()
  if (!smartCaEnvironment || !SMARTCA_ENVIRONMENTS.has(smartCaEnvironment)) {
    throw new Error('SMARTCA_ENV_INVALID')
  }

  const baseConfig = {
    ...staticConfig.expo,
    ...config,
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
