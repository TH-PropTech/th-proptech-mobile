import { describe, expect, it } from 'vitest'
import withVnptSmartCa from './with-vnpt-smartca.js'
import nativeSources from './vnpt-smartca-native-sources.js'

const {
  addAndroidDependency,
  addAndroidPackage,
  addJitPackRepository,
  configureInfoPlist,
} = withVnptSmartCa
const {
  ANDROID_MODULE_SOURCE,
  IOS_APP_DELEGATE_BRIDGE_SOURCE,
  IOS_MODULE_SOURCE,
} = nativeSources

describe('VNPT SmartCA Expo config plugin', () => {
  it('adds Android repository, pinned SDK, and native package idempotently', () => {
    const projectGradle = 'allprojects { repositories { mavenCentral() } }'
    const appGradle =
      'dependencies { implementation("com.facebook.react:react-android") }'
    const mainApplication = `package vn.thproptech.mobile

import expo.modules.ReactActivityDelegateWrapper

override fun getPackages(): List<ReactPackage> =
  PackageList(this).packages.apply {
  }
`

    const withRepository = addJitPackRepository(projectGradle)
    const withDependency = addAndroidDependency(appGradle)
    const withPackage = addAndroidPackage(mainApplication)

    expect(withRepository).toContain('maven { url "https://jitpack.io" }')
    expect(addJitPackRepository(withRepository)).toBe(withRepository)
    expect(withDependency).toContain(
      'implementation "com.github.VNPTSmartCA:android-sdk:1.0.3"'
    )
    expect(addAndroidDependency(withDependency)).toBe(withDependency)
    expect(withPackage).toContain(
      'import vn.thproptech.mobile.smartca.VNPTSmartCAPackage'
    )
    expect(withPackage).toContain('add(VNPTSmartCAPackage())')
    expect(addAndroidPackage(withPackage)).toBe(withPackage)
  })

  it('adds iOS callback schemes without enabling unrestricted transport', () => {
    const result = configureInfoPlist(
      {
        CFBundleURLTypes: [{ CFBundleURLSchemes: ['thproptech'] }],
      },
      '4355-client.apps.smartcaapi.com'
    )

    expect(result.CFBundleURLTypes).toEqual([
      {
        CFBundleURLSchemes: ['thproptech', '4355-client.apps.smartcaapi.com'],
      },
    ])
    expect(result.LSApplicationQueriesSchemes).toEqual([
      'vnptsmartca',
      'vnptsmartcademo',
    ])
    expect(JSON.stringify(result)).not.toContain('NSAllowsArbitraryLoads')
  })

  it('generates native bridges for documented Android and iOS callbacks', () => {
    expect(ANDROID_MODULE_SOURCE).toContain(
      'Transaction.ENVIRONMENT.DEVELOPMENT'
    )
    expect(ANDROID_MODULE_SOURCE).toContain('requestVNPTSmartCACallback')
    expect(ANDROID_MODULE_SOURCE).toContain('onActivityResult')
    // Non-null Activity/Intent overrides and context-based activity lookup
    // are what the current React Native ActivityEventListener requires.
    expect(ANDROID_MODULE_SOURCE).toContain(
      'val activity = context.currentActivity'
    )
    expect(ANDROID_MODULE_SOURCE).toContain('activity: Activity,')
    expect(ANDROID_MODULE_SOURCE).toContain(
      'override fun onNewIntent(intent: Intent)'
    )
    expect(ANDROID_MODULE_SOURCE).toContain('VNPTSmartCAResult')
    expect(IOS_APP_DELEGATE_BRIDGE_SOURCE).toContain('receiveBackLink')
    expect(IOS_MODULE_SOURCE).toContain(
      '<VNPTSmartCA>NotificationCenterReceived'
    )
    expect(IOS_MODULE_SOURCE).toContain('VNPTSmartCAResult')
  })
})
