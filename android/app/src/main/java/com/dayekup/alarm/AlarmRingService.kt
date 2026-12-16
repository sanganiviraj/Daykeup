package com.dayekup.alarm

import android.app.Service
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.content.pm.ServiceInfo
import android.os.Build
import android.os.IBinder

// Foreground service that keeps the alarm sound alive while the app is backgrounded or killed.
class AlarmRingService : Service() {

    private var unlockReceiver: BroadcastReceiver? = null

    override fun onBind(intent: Intent?): IBinder? = null

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        // A null intent means the system restarted the service after the process died while an
        // alarm was ringing: restore the alarm from storage instead of going silent.
        val restored = if (intent == null) AlarmStorage.getRinging(this) else null
        if (intent == null && restored == null) {
            stopSelf()
            return START_NOT_STICKY
        }
        val alarmId = intent?.getStringExtra("ALARM_ID") ?: restored?.alarmId ?: "default_alarm"
        val alarmTitle = intent?.getStringExtra("ALARM_TITLE") ?: restored?.title ?: "Dayekup Wake Up"
        val soundUri = if (intent != null) intent.getStringExtra("ALARM_SOUND_URI") else restored?.soundUri
        val vibrate = intent?.getBooleanExtra("ALARM_VIBRATE", true) ?: restored?.vibrate ?: true

        // Must be promoted to foreground right away. If that is refused, the notification carries
        // its own system alarm sound so the ring is not lost when the process is stopped.
        var foreground = true
        try {
            val notification =
                AlarmReceiver.buildAlarmNotification(this, alarmId, alarmTitle, soundUri, vibrate)
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                startForeground(
                    AlarmReceiver.NOTIFICATION_ID,
                    notification,
                    ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK
                )
            } else {
                startForeground(AlarmReceiver.NOTIFICATION_ID, notification)
            }
        } catch (e: Exception) {
            foreground = false
            CrashLog.record(e, "startForeground failed")
        }

        AlarmReceiver.ringAlarm(this, alarmId, alarmTitle, soundUri, vibrate, viaService = foreground)
        registerUnlockReceiver(alarmId, alarmTitle, soundUri, vibrate)
        return START_STICKY
    }

    // The full-screen intent only shows over the lock screen. Once the user unlocks, Android
    // downgrades it to a heads-up, so bring the alarm screen up as soon as the device unlocks.
    private fun registerUnlockReceiver(
        alarmId: String,
        alarmTitle: String,
        soundUri: String?,
        vibrate: Boolean
    ) {
        unregisterUnlockReceiver()
        val receiver = object : BroadcastReceiver() {
            override fun onReceive(context: Context, intent: Intent) {
                if (!AlarmAudioPlayer.isRinging()) return
                val launch = Intent(context, com.dayekup.MainActivity::class.java).apply {
                    action = "com.dayekup.ACTION_ALARM_FULLSCREEN"
                    addFlags(
                        Intent.FLAG_ACTIVITY_NEW_TASK or
                        Intent.FLAG_ACTIVITY_CLEAR_TOP or
                        Intent.FLAG_ACTIVITY_SINGLE_TOP
                    )
                    putExtra("ALARM_TRIGGERED", true)
                    putExtra("ALARM_ID", alarmId)
                    putExtra("ALARM_TITLE", alarmTitle)
                    putExtra("ALARM_SOUND_URI", soundUri)
                    putExtra("ALARM_VIBRATE", vibrate)
                }
                try {
                    context.startActivity(launch)
                } catch (e: Exception) {
                    CrashLog.record(e, "relaunch on unlock")
                }
            }
        }
        unlockReceiver = receiver
        registerReceiver(receiver, IntentFilter(Intent.ACTION_USER_PRESENT))
    }

    private fun unregisterUnlockReceiver() {
        unlockReceiver?.let {
            try {
                unregisterReceiver(it)
            } catch (_: Exception) {}
        }
        unlockReceiver = null
    }

    override fun onDestroy() {
        unregisterUnlockReceiver()
        // Only stop the sound when the ring was really ended. If the system is tearing the service
        // down while the alarm is still active, START_STICKY brings it back and rings again.
        if (AlarmStorage.getRinging(this) == null) AlarmAudioPlayer.stop()
        super.onDestroy()
    }
}
