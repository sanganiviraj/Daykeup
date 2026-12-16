package com.dayekup.alarm

import android.content.Context
import java.util.Calendar

// Re-registers every stored alarm with AlarmManager. Needed after a reboot or app update (AlarmManager
// forgets everything), after the clock, date or timezone changes (triggers are absolute instants), and
// when the exact-alarm permission is granted again.
object AlarmRearm {

    fun rearmAll(context: Context, reason: String, now: Long = System.currentTimeMillis()) {
        CrashLog.log("rearm all alarms: $reason")
        for (alarm in AlarmStorage.getAllAlarms(context)) {
            try {
                rearmOne(context, alarm, now)
            } catch (e: Exception) {
                CrashLog.record(e, "rearm ${alarm.id}")
            }
        }
    }

    private fun rearmOne(context: Context, alarm: StoredAlarm, now: Long) {
        if (alarm.repeatDays.isNotEmpty()) {
            // Repeating: always the next wall-clock occurrence from now (also covers a missed day).
            AlarmScheduler.rearmRepeating(context, alarm, now)
            return
        }
        if (alarm.triggerTime <= now) return // one-time alarm already fired or missed: never ring late

        // One-time alarm: keep the wall-clock time the user chose if the clock or timezone moved it.
        val cal = Calendar.getInstance().apply { timeInMillis = alarm.triggerTime }
        val matchesWallClock = alarm.hour < 0 ||
            (cal.get(Calendar.HOUR_OF_DAY) == alarm.hour && cal.get(Calendar.MINUTE) == alarm.minute)
        if (matchesWallClock) {
            AlarmScheduler.schedule(context, alarm)
            return
        }
        AlarmTime.nextOccurrence(alarm.hour, alarm.minute, emptyList(), now)?.let { next ->
            val updated = alarm.copy(triggerTime = next)
            AlarmStorage.saveAlarm(context, updated)
            AlarmScheduler.schedule(context, updated)
        }
    }
}
