package com.dayekup

import android.app.Application
import com.dayekup.alarm.CrashLog
import com.dayekup.alarm.NativeAlarmPackage
import com.facebook.react.PackageList
import com.facebook.react.ReactApplication
import com.facebook.react.ReactHost
import com.facebook.react.ReactNativeApplicationEntryPoint.loadReactNative
import com.facebook.react.defaults.DefaultReactHost.getDefaultReactHost

class MainApplication : Application(), ReactApplication {

  override val reactHost: ReactHost by lazy {
    getDefaultReactHost(
      context = applicationContext,
      packageList =
        PackageList(this).packages.apply {
          add(NativeAlarmPackage())
        },
    )
  }

  override fun onCreate() {
    super.onCreate()
    CrashLog.init(this)
    loadReactNative(this)
  }
}
