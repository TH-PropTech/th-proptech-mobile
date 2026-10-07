const fs = require('node:fs')
const path = require('node:path')
const {
  AndroidConfig,
  IOSConfig,
  withAndroidManifest,
  withAppBuildGradle,
  withAppDelegate,
  withInfoPlist,
  withMainApplication,
  withProjectBuildGradle,
  withXcodeProject,
} = require('@expo/config-plugins')
const {
  ANDROID_MODULE_SOURCE,
  ANDROID_PACKAGE_SOURCE,
  IOS_APP_DELEGATE_BRIDGE_SOURCE,
  IOS_EXTERN_SOURCE,
  IOS_MODULE_SOURCE,
} = require('./vnpt-smartca-native-sources.js')

const ANDROID_DEPENDENCY =
  'implementation "com.github.VNPTSmartCA:android-sdk:1.0.3"'
const JITPACK_REPOSITORY = 'maven { url "https://jitpack.io" }'
const ANDROID_IMPORT = 'import vn.thproptech.mobile.smartca.VNPTSmartCAPackage'
const ANDROID_PACKAGE = 'add(VNPTSmartCAPackage())'

function addJitPackRepository(contents) {
  if (/https?:\/\/(?:www\.)?jitpack\.io/.test(contents)) return contents
  return contents.replace(
    /allprojects\s*\{\s*repositories\s*\{/,
    match => `${match}\n    ${JITPACK_REPOSITORY}`
  )
}

function addAndroidDependency(contents) {
  if (contents.includes(ANDROID_DEPENDENCY)) return contents
  return contents.replace(
    /dependencies\s*\{/,
    match => `${match}\n    ${ANDROID_DEPENDENCY}`
  )
}

function addAndroidPackage(contents) {
  let result = contents
  if (!result.includes(ANDROID_IMPORT)) {
    const lastImport = [...result.matchAll(/^import .+$/gm)].at(-1)
    if (!lastImport) throw new Error('SMARTCA_MAIN_APPLICATION_IMPORTS_MISSING')
    const insertAt = lastImport.index + lastImport[0].length
    result = `${result.slice(0, insertAt)}\n${ANDROID_IMPORT}${result.slice(insertAt)}`
  }
  if (!result.includes(ANDROID_PACKAGE)) {
    result = result.replace(
      /PackageList\(this\)\.packages\.apply\s*\{/,
      match => `${match}\n      ${ANDROID_PACKAGE}`
    )
  }
  return result
}

function configureInfoPlist(infoPlist, clientId) {
  const urlTypes = Array.isArray(infoPlist.CFBundleURLTypes)
    ? infoPlist.CFBundleURLTypes.map(item => ({ ...item }))
    : [{ CFBundleURLSchemes: ['thproptech'] }]
  const firstType = urlTypes[0] ?? { CFBundleURLSchemes: ['thproptech'] }
  const schemes = Array.isArray(firstType.CFBundleURLSchemes)
    ? firstType.CFBundleURLSchemes
    : ['thproptech']
  firstType.CFBundleURLSchemes = [...new Set([...schemes, clientId])]
  urlTypes[0] = firstType
  const querySchemes = Array.isArray(infoPlist.LSApplicationQueriesSchemes)
    ? infoPlist.LSApplicationQueriesSchemes
    : []
  return {
    ...infoPlist,
    CFBundleURLTypes: urlTypes,
    LSApplicationQueriesSchemes: [
      ...new Set([...querySchemes, 'vnptsmartca', 'vnptsmartcademo']),
    ],
  }
}

function patchIosAppDelegate(contents) {
  if (contents.includes(IOS_APP_DELEGATE_BRIDGE_SOURCE)) return contents
  let result = contents
  if (!result.includes('import VNPTSmartCAiOSSDK')) {
    result = result.replace(
      /import UIKit/,
      'import UIKit\nimport VNPTSmartCAiOSSDK'
    )
  }
  const openMethod =
    /(public override func application\([\s\S]*?open url: URL,[\s\S]*?\) -> Bool \{)/
  if (!openMethod.test(result)) {
    throw new Error('SMARTCA_IOS_OPEN_URL_HANDLER_MISSING')
  }
  return result.replace(
    openMethod,
    match => `${match}\n    ${IOS_APP_DELEGATE_BRIDGE_SOURCE}`
  )
}

function writeAndroidSources(platformProjectRoot) {
  const target = path.join(
    platformProjectRoot,
    'app/src/main/java/vn/thproptech/mobile/smartca'
  )
  fs.mkdirSync(target, { recursive: true })
  fs.writeFileSync(
    path.join(target, 'VNPTSmartCAModule.kt'),
    ANDROID_MODULE_SOURCE
  )
  fs.writeFileSync(
    path.join(target, 'VNPTSmartCAPackage.kt'),
    ANDROID_PACKAGE_SOURCE
  )
}

function addIosSources(config) {
  const projectName = config.modRequest.projectName
  if (!projectName) throw new Error('SMARTCA_IOS_PROJECT_NAME_MISSING')
  const groupName = `${projectName}/SmartCA`
  const sourceRoot = config.modRequest.platformProjectRoot
  const sources = [
    ['VNPTSmartCAModule.swift', IOS_MODULE_SOURCE],
    ['VNPTSmartCAModule.m', IOS_EXTERN_SOURCE],
  ]
  for (const [fileName, contents] of sources) {
    const relativePath = `${groupName}/${fileName}`
    const absolutePath = path.join(sourceRoot, relativePath)
    fs.mkdirSync(path.dirname(absolutePath), { recursive: true })
    fs.writeFileSync(absolutePath, contents)
    if (!config.modResults.hasFile(relativePath)) {
      config.modResults = IOSConfig.XcodeUtils.addBuildSourceFileToGroup({
        filepath: relativePath,
        groupName,
        project: config.modResults,
      })
    }
  }
  return config
}

function withVnptSmartCa(config, options = {}) {
  const clientId = options.clientId?.trim()
  if (!clientId) throw new Error('SMARTCA_CLIENT_ID_MISSING')

  config = withProjectBuildGradle(config, next => {
    next.modResults.contents = addJitPackRepository(next.modResults.contents)
    return next
  })
  config = withAppBuildGradle(config, next => {
    next.modResults.contents = addAndroidDependency(next.modResults.contents)
    return next
  })
  config = withMainApplication(config, next => {
    next.modResults.contents = addAndroidPackage(next.modResults.contents)
    writeAndroidSources(next.modRequest.platformProjectRoot)
    return next
  })
  config = withAndroidManifest(config, next => {
    AndroidConfig.Permissions.ensurePermissions(next.modResults, [
      'android.permission.INTERNET',
    ])
    return next
  })
  config = withInfoPlist(config, next => {
    next.modResults = configureInfoPlist(next.modResults, clientId)
    return next
  })
  config = withAppDelegate(config, next => {
    next.modResults.contents = patchIosAppDelegate(next.modResults.contents)
    return next
  })
  return withXcodeProject(config, addIosSources)
}

module.exports = withVnptSmartCa
module.exports.addAndroidDependency = addAndroidDependency
module.exports.addAndroidPackage = addAndroidPackage
module.exports.addJitPackRepository = addJitPackRepository
module.exports.configureInfoPlist = configureInfoPlist
module.exports.patchIosAppDelegate = patchIosAppDelegate
