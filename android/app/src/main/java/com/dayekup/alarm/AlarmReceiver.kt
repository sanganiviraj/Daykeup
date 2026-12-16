package com.dayekup.alarm

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.media.AudioAttributes
import android.media.RingtoneManager
import android.os.Build
import androidx.core.app.NotificationCompat
import com.dayekup.MainActivity
import com.dayekup.R

class AlarmReceiver : BroadcastReceiver() {
    companion object {
        // Silent channel: sound and vibration come from AlarmAudioPlayer (a custom song, vibration
        // toggle, looping). The notification only carries the full-screen intent.
        const val CHANNEL_ID = "dayekup_alarm_v6"
        // Backup channel with its own system-played alarm sound, used only when the ring service
        // cannot start. The sound is played by the system, so it survives our process being killed.
        const val LOUD_CHANNEL_ID = "dayekup_alarm_loud_v1"
        const val NOTIFICATION_ID = 10001
        private const val ACTION_FULLSCREEN = "com.dayekup.ACTION_ALARM_FULLSCREEN"

        // Everything that ends a ring: sound, vibration, wake locks, notification, service, state.
        fun dismissAlarm(context: Context) {
            try {
                AlarmAudioPlayer.stop()
                AlarmStorage.clearRinging(context)
                NativeAlarmModule.setPendingAlarmLaunch(null)
                (context.getSystemService(Context.NOTIFICATION_SERVICE) as? NotificationManager)
                    ?.cancel(NOTIFICATION_ID)
                context.stopService(Intent(context, AlarmRingService::class.java))
            } catch (e: Exception) {
                CrashLog.record(e, "dismissAlarm")
            }
        }

        fun createNotificationChannels(context: Context) {
            if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return
            val manager =
                context.getSystemService(Context.NOTIFICATION_SERVICE) as? NotificationManager ?: return
            try {
                for (old in listOf("dayekup_alarm_v3", "dayekup_alarm_v4", "dayekup_alarm_v5")) {
                    manager.deleteNotificationChannel(old)
                }

                manager.createNotificationChannel(
                    NotificationChannel(
                        CHANNEL_ID,
                        context.getString(R.string.alarm_channel_name),
                        NotificationManager.IMPORTANCE_HIGH
                    ).apply {
                        description = context.getString(R.string.alarm_channel_description)
                        setSound(null, null)
                        enableVibration(false)
                        setBypassDnd(true)
                        lockscreenVisibility = Notification.VISIBILITY_PUBLIC
                    }
                )

                val alarmAudio = AudioAttributes.Builder()
                    .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
                    .setUsage(AudioAttributes.USAGE_ALARM)
                    .build()
                val defaultSound = RingtoneManager.getDefaultUri(RingtoneManager.TYPE_ALARM)
                    ?: RingtoneManager.getDefaultUri(RingtoneManager.TYPE_RINGTONE)
                manager.createNotificationChannel(
                    NotificationChannel(
                        LOUD_CHANNEL_ID,
                        context.getString(R.string.alarm_loud_channel_name),
                        NotificationManager.IMPORTANCE_HIGH
                    ).apply {
                        description = context.getString(R.string.alarm_loud_channel_description)
                        setSound(defaultSound, alarmAudio)
                        enableVibration(true)
                        vibrationPattern = longArrayOf(0, 1000, 500, 1000)
                        setBypassDnd(true)
                        lockscreenVisibility = Notification.VISIBILITY_PUBLIC
                    }
                )
            } catch (e: Exception) {
                CrashLog.record(e, "createNotificationChannels")
            }
        }

        fun showAlarmNotification(
            context: Context,
            alarmId: String,
            alarmTitle: String,
            soundUri: String?,
            vibrate: Boolean,
            loud: Boolean = false
        ) {
            try {
                val notification = buildAlarmNotification(context, alarmId, alarmTitle, soundUri, vibrate, loud)
                (context.getSystemService(Context.NOTIFICATION_SERVICE) as? NotificationManager)
                    ?.notify(NOTIFICATION_ID, notification)
            } catch (e: Exception) {
                CrashLog.record(e, "showAlarmNotification")
            }
        }

        private fun alarmLaunchIntent(
            context: Context,
            alarmId: String,
            alarmTitle: String,
            soundUri: String?,
            vibrate: Boolean
        ): Intent = Intent(context, MainActivity::class.java).apply {
            action = ACTION_FULLSCREEN
            addFlags(
                Intent.FLAG_ACTIVITY_NEW_TASK or
                    Intent.FLAG_ACTIVITY_CLEAR_TOP or
                    Intent.FLAG_ACTIVITY_SINGLE_TOP or
                    Intent.FLAG_INCLUDE_STOPPED_PACKAGES
            )
            putExtra("ALARM_TRIGGERED", true)
            putExtra("ALARM_ID", alarmId)
            putExtra("ALARM_TITLE", alarmTitle)
            putExtra("ALARM_SOUND_URI", soundUri)
            putExtra("ALARM_VIBRATE", vibrate)
        }

        fun buildAlarmNotification(
            context: Context,
            alarmId: String,
            alarmTitle: String,
            soundUri: String?,
            vibrate: Boolean,
            loud: Boolean = false
        ): Notification {
            createNotificationChannels(context)

            val pendingIntent = PendingIntent.getActivity(
                context,
                alarmId.hashCode(),
                alarmLaunchIntent(context, alarmId, alarmTitle, soundUri, vibrate),
                PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
            )

            val notification = NotificationCompat.Builder(context, if (loud) LOUD_CHANNEL_ID else CHANNEL_ID)
                .setSmallIcon(R.mipmap.ic_launcher)
                .setContentTitle(alarmTitle)
                .setContentText(context.getString(R.string.alarm_notification_text))
                .setPriority(NotificationCompat.PRIORITY_MAX)
                .setCategory(NotificationCompat.CATEGORY_ALARM)
                .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
                .setContentIntent(pendingIntent)
                .setFullScreenIntent(pendingIntent, true)
                .setAutoCancel(false)
                .setOngoing(true)
                .setOnlyAlertOnce(!loud)
                .build()

            notification.flags = notification.flags or Notification.FLAG_ONGOING_EVENT
            if (loud) notification.flags = notification.flags or Notification.FLAG_INSISTENT
            return notification
        }

        // Android 14+ can revoke the full-screen intent; the ring then continues with a heads-up only.
        private fun logFullScreenIntentState(context: Context) {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.UPSIDE_DOWN_CAKE) {
                val manager = context.getSystemService(Context.NOTIFICATION_SERVICE) as? NotificationManager
                if (manager != null && !manager.canUseFullScreenIntent()) {
                    CrashLog.log("permission denied: full-screen intent (heads-up only)")
                }
            }
        }

        // Wakes the screen, starts sound + vibration (unless already ringing for this alarm), tells
        // React Native and tries to open the app. [viaService] is false when the ring service could
        // not start: the notification then carries its own system sound as a backup.
        fun ringAlarm(
            context: Context,
            alarmId: String,
            alarmTitle: String,
            soundUri: String?,
            vibrate: Boolean,
            viaService: Boolean = true
        ) {
            AlarmWakeLocks.acquireScreen(context, 30_000)
            AlarmStorage.setRinging(context, RingingState(alarmId, alarmTitle, soundUri, vibrate))

            val alreadyRinging = AlarmAudioPlayer.isRinging() &&
                AlarmAudioPlayer.ringingAlarmId() == alarmId && !AlarmAudioPlayer.isPaused()
            if (!alreadyRinging) {
                AlarmAudioPlayer.start(context, soundUri, vibrate, alarmId)
            }
            CrashLog.log("alarm rang (service=$viaService)")

            NativeAlarmModule.setPendingAlarmLaunch(alarmId)
            NativeAlarmModule.emitAlarmTrigger(alarmId, alarmTitle)

            logFullScreenIntentState(context)
            showAlarmNotification(context, alarmId, alarmTitle, soundUri, vibrate, loud = !viaService)

            try {
                context.startActivity(alarmLaunchIntent(context, alarmId, alarmTitle, soundUri, vibrate))
            } catch (e: Exception) {
                // Blocked background start is expected; the full-screen notification covers it.
                CrashLog.log("direct activity start blocked: ${e.javaClass.simpleName}")
            }
        }
    }

    override fun onReceive(context: Context, intent: Intent) {
        val alarmId = intent.getStringExtra("ALARM_ID") ?: "default_alarm"
        val alarmTitle = intent.getStringExtra("ALARM_TITLE") ?: "Dayekup Wake Up"
        val soundUri = intent.getStringExtra("ALARM_SOUND_URI")
        val vibrate = intent.getBooleanExtra("ALARM_VIBRATE", true)

        CrashLog.log("alarm fired")
        // Bridges the gap until the ring service takes over; always released by its timeout.
        AlarmWakeLocks.acquireCpu(context, 30_000)

        // Arm tomorrow's (or the next selected day's) alarm first, so a repeating alarm keeps
        // working even if the app is never opened after this one rings.
        try {
            AlarmStorage.getAlarm(context, alarmId)?.let { stored ->
                if (stored.repeatDays.isNotEmpty()) AlarmScheduler.rearmRepeating(context, stored)
            }
        } catch (e: Exception) {
            CrashLog.record(e, "rearm repeating after fire")
        }

        // The same alarm delivered twice must not restart the sound.
        if (AlarmAudioPlayer.isRinging() && AlarmAudioPlayer.ringingAlarmId() == alarmId &&
            !AlarmAudioPlayer.isPaused()
        ) {
            return
        }

        AlarmStorage.setRinging(context, RingingState(alarmId, alarmTitle, soundUri, vibrate))

        // The alarm broadcast runs even when the app is backgrounded or killed. A foreground
        // service keeps the sound playing; if it cannot start (Android 12+ background-start limits,
        // Android 14 foreground-service type rules), ring from here with the backup notification
        // sound so the alarm is never silent.
        try {
            val serviceIntent = Intent(context, AlarmRingService::class.java).apply {
                putExtra("ALARM_ID", alarmId)
                putExtra("ALARM_TITLE", alarmTitle)
                putExtra("ALARM_SOUND_URI", soundUri)
                putExtra("ALARM_VIBRATE", vibrate)
            }
            context.startForegroundService(serviceIntent)
        } catch (e: Exception) {
            CrashLog.record(e, "startForegroundService failed, ringing from receiver")
            ringAlarm(context, alarmId, alarmTitle, soundUri, vibrate, viaService = false)
        }
    }
}
