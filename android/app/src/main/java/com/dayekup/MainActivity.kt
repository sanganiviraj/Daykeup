package com.dayekup

import android.content.Intent
import android.os.Build
import android.os.Bundle
import android.view.WindowManager
import com.dayekup.alarm.AlarmAudioPlayer
import com.dayekup.alarm.AlarmRingService
import com.dayekup.alarm.AlarmStorage
import com.dayekup.alarm.AlarmWakeLocks
import com.dayekup.alarm.CrashLog
import com.dayekup.alarm.NativeAlarmModule
import com.facebook.react.ReactActivity
import com.facebook.react.ReactActivityDelegate
import com.facebook.react.defaults.DefaultNewArchitectureEntryPoint.fabricEnabled
import com.facebook.react.defaults.DefaultReactActivityDelegate

class MainActivity : ReactActivity() {

  override fun getMainComponentName(): String = "Dayekup"

  override fun onCreate(savedInstanceState: Bundle?) {
    setupLockScreenFlags()
    super.onCreate(savedInstanceState)
    setupLockScreenFlags()
    handleAlarmIntent(intent)
    resumeRingIfProcessWasKilled()
  }

  override fun onNewIntent(intent: Intent) {
    super.onNewIntent(intent)
    setIntent(intent)
    setupLockScreenFlags()
    handleAlarmIntent(intent)
  }

  override fun onAttachedToWindow() {
    super.onAttachedToWindow()
    setupLockScreenFlags()
  }

  override fun onResume() {
    super.onResume()
    setupLockScreenFlags()
  }

  override fun onWindowFocusChanged(hasFocus: Boolean) {
    super.onWindowFocusChanged(hasFocus)
    if (hasFocus) {
      setupLockScreenFlags()
    }
  }

  private fun setupLockScreenFlags() {
    // 1. Keep screen turned on and awake during ringing
    window.addFlags(
      WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON or
      WindowManager.LayoutParams.FLAG_ALLOW_LOCK_WHILE_SCREEN_ON
    )

    // 2. Modern Android 8.0+ (API 27+) Lock Screen APIs: Show directly over the lock screen without requiring user to unlock
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O_MR1) {
      setShowWhenLocked(true)
      setTurnScreenOn(true)
    }

    // 3. Set standard window flags for all Android versions and OEM skins (Xiaomi, Samsung, Oppo, Vivo, etc.)
    // Note: Never use FLAG_DISMISS_KEYGUARD here because on secure devices (PIN/Pattern/Fingerprint)
    // FLAG_DISMISS_KEYGUARD prompts the user to unlock before showing the window, whereas
    // FLAG_SHOW_WHEN_LOCKED displays the alarm window directly ON TOP of the lock screen!
    @Suppress("DEPRECATION")
    window.addFlags(
      WindowManager.LayoutParams.FLAG_SHOW_WHEN_LOCKED or
      WindowManager.LayoutParams.FLAG_TURN_SCREEN_ON
    )
  }

  private fun handleAlarmIntent(intent: Intent?) {
    if (intent != null && intent.getBooleanExtra("ALARM_TRIGGERED", false)) {
      val alarmId = intent.getStringExtra("ALARM_ID") ?: "default_alarm"
      val alarmTitle = intent.getStringExtra("ALARM_TITLE") ?: "Dayekup Wake Up"
      val soundUri = intent.getStringExtra("ALARM_SOUND_URI")
      val vibrate = intent.getBooleanExtra("ALARM_VIBRATE", true)

      // The screen is already turned on by the window flags; one shared, time-limited wake lock
      // covers the moment before the window shows.
      AlarmWakeLocks.acquireScreen(this, 30_000)

      // Only an alarm that is still active may (re)start sound: opening a stale notification after
      // the alarm was finished must not ring again.
      if (AlarmStorage.getRinging(this) != null &&
          !AlarmAudioPlayer.isRinging() && !AlarmAudioPlayer.isPaused()) {
        AlarmAudioPlayer.start(this, soundUri, vibrate, alarmId)
      }

      NativeAlarmModule.setPendingAlarmLaunch(alarmId)
      NativeAlarmModule.emitAlarmTrigger(alarmId, alarmTitle)
    }
  }

  // The process can die while an alarm is ringing (memory pressure, OEM cleaner). Opening the app
  // afterwards must bring the ring back, not leave the user on a silent home screen.
  private fun resumeRingIfProcessWasKilled() {
    val ringing = AlarmStorage.getRinging(this) ?: return
    if (AlarmAudioPlayer.isRinging() || AlarmAudioPlayer.isPaused()) return
    try {
      startForegroundService(
        Intent(this, AlarmRingService::class.java).apply {
          putExtra("ALARM_ID", ringing.alarmId)
          putExtra("ALARM_TITLE", ringing.title)
          putExtra("ALARM_SOUND_URI", ringing.soundUri)
          putExtra("ALARM_VIBRATE", ringing.vibrate)
        }
      )
    } catch (e: Exception) {
      CrashLog.record(e, "resume ring after process death")
      AlarmAudioPlayer.start(this, ringing.soundUri, ringing.vibrate, ringing.alarmId)
    }
  }

  override fun createReactActivityDelegate(): ReactActivityDelegate =
      DefaultReactActivityDelegate(this, mainComponentName, fabricEnabled)
}
