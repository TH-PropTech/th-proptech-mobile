const ANDROID_MODULE_SOURCE = `package vn.thproptech.mobile.smartca

import android.app.Activity
import android.content.ActivityNotFoundException
import android.content.Intent
import com.facebook.react.bridge.ActivityEventListener
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.facebook.react.bridge.ReadableMap
import com.facebook.react.modules.core.DeviceEventManagerModule
import com.vnpt.egov.vnptsmartcaandroidsdk.ParameterNameTransaction
import com.vnpt.egov.vnptsmartcaandroidsdk.Transaction

class VNPTSmartCAModule(
  private val context: ReactApplicationContext,
) : ReactContextBaseJavaModule(context), ActivityEventListener {
  init {
    context.addActivityEventListener(this)
  }

  /** Transaction the most recent \`open()\` was launched with; echoed back to JS on result. */
  private var pendingTransactionId: String? = null

  override fun getName(): String = "VNPTSmartCA"

  @ReactMethod
  fun open(input: ReadableMap, promise: Promise) {
    val activity = context.currentActivity
    val clientId = input.getString("clientId")
    val transactionId = input.getString("transactionId")
    val environment = input.getString("environment")
    if (activity == null || clientId.isNullOrBlank() || transactionId.isNullOrBlank()) {
      promise.reject("SMARTCA_INVALID_INPUT", "SmartCA requires an activity, clientId, and transactionId")
      return
    }
    pendingTransactionId = transactionId

    val targetEnvironment = if (environment == "PRODUCTION") {
      Transaction.ENVIRONMENT.PRODUCTION
    } else {
      Transaction.ENVIRONMENT.DEVELOPMENT
    }
    val eventValue = hashMapOf(
      ParameterNameTransaction.CLIENT_ID to clientId,
      ParameterNameTransaction.TRAN_ID to transactionId,
    )
    try {
      Transaction.getInstance().setEnvironment(targetEnvironment)
      Transaction.getInstance().requestVNPTSmartCACallback(activity, eventValue)
      promise.resolve(null)
    } catch (error: ActivityNotFoundException) {
      promise.reject("SMARTCA_NOT_INSTALLED", "VNPT SmartCA is not installed")
    } catch (error: Exception) {
      promise.reject("SMARTCA_OPEN_FAILED", "VNPT SmartCA could not be opened")
    }
  }

  override fun onActivityResult(
    activity: Activity,
    requestCode: Int,
    resultCode: Int,
    data: Intent?,
  ) {
    if (requestCode != Transaction.getInstance().REQUEST_CODE_VNPT_SMARTCA) return
    val payload = Arguments.createMap()
    val extras = data?.extras
    if (resultCode != Activity.RESULT_OK || extras == null || !extras.containsKey("status")) {
      payload.putInt("resultCode", resultCode)
    } else {
      payload.putString("status", extras.get("status").toString())
    }
    pendingTransactionId?.let { payload.putString("transactionId", it) }
    context
      .getJSModule(DeviceEventManagerModule.RCTDeviceEventEmitter::class.java)
      .emit("VNPTSmartCAResult", payload)
  }

  override fun onNewIntent(intent: Intent) = Unit
}
`

const ANDROID_PACKAGE_SOURCE = `package vn.thproptech.mobile.smartca

import com.facebook.react.ReactPackage
import com.facebook.react.bridge.NativeModule
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.uimanager.ViewManager

class VNPTSmartCAPackage : ReactPackage {
  override fun createNativeModules(
    reactContext: ReactApplicationContext,
  ): List<NativeModule> = listOf(VNPTSmartCAModule(reactContext))

  override fun createViewManagers(
    reactContext: ReactApplicationContext,
  ): List<ViewManager<*, *>> = emptyList()
}
`

const IOS_MODULE_SOURCE = `import Foundation
import React
import VNPTSmartCAiOSSDK

@objc(VNPTSmartCA)
final class VNPTSmartCAModule: RCTEventEmitter {
  private static let resultNotification = Notification.Name(
    rawValue: "<VNPTSmartCA>NotificationCenterReceived"
  )

  override init() {
    super.init()
    NotificationCenter.default.addObserver(
      self,
      selector: #selector(receiveResult(_:)),
      name: Self.resultNotification,
      object: nil
    )
  }

  deinit {
    NotificationCenter.default.removeObserver(self)
  }

  override static func requiresMainQueueSetup() -> Bool { true }
  override func supportedEvents() -> [String] { ["VNPTSmartCAResult"] }

  @objc(open:resolver:rejecter:)
  func open(
    _ input: NSDictionary,
    resolver resolve: RCTPromiseResolveBlock,
    rejecter reject: RCTPromiseRejectBlock
  ) {
    guard
      let clientId = input["clientId"] as? String,
      let transactionId = input["transactionId"] as? String,
      let environment = input["environment"] as? String
    else {
      reject("SMARTCA_INVALID_INPUT", "SmartCA input is invalid", nil)
      return
    }

    let info = NSMutableDictionary()
    info["clientId"] = clientId
    info["tranId"] = transactionId
    let targetEnvironment = environment == "PRODUCTION"
      ? VNPTSmartCATransaction.ENVIRONMENT.PRODUCTION
      : VNPTSmartCATransaction.ENVIRONMENT.DEMO
    VNPTSmartCATransaction.setEnvironment(_environment: targetEnvironment)
    VNPTSmartCATransaction.createTransactionInformation(info: info)
    VNPTSmartCATransaction.handleOpen()
    resolve(nil)
  }

  @objc private func receiveResult(_ notification: Notification) {
    guard
      let response = notification.object as? NSDictionary,
      let rawStatus = response["status"]
    else {
      sendEvent(withName: "VNPTSmartCAResult", body: ["resultCode": -1])
      return
    }
    sendEvent(
      withName: "VNPTSmartCAResult",
      body: ["status": String(describing: rawStatus)]
    )
  }
}
`

const IOS_EXTERN_SOURCE = `#import <React/RCTBridgeModule.h>
#import <React/RCTEventEmitter.h>

@interface RCT_EXTERN_MODULE(VNPTSmartCA, RCTEventEmitter)
RCT_EXTERN_METHOD(
  open:(NSDictionary *)input
  resolver:(RCTPromiseResolveBlock)resolve
  rejecter:(RCTPromiseRejectBlock)reject
)
@end
`

const IOS_APP_DELEGATE_BRIDGE_SOURCE = `VNPTSmartCATransaction.receiveBackLink(
  url: url,
  sourceApp: options[UIApplication.OpenURLOptionsKey.sourceApplication] as? String ?? ""
)`

module.exports = {
  ANDROID_MODULE_SOURCE,
  ANDROID_PACKAGE_SOURCE,
  IOS_APP_DELEGATE_BRIDGE_SOURCE,
  IOS_EXTERN_SOURCE,
  IOS_MODULE_SOURCE,
}
