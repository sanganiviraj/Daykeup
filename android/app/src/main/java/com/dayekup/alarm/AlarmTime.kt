package com.dayekup.alarm

import java.util.Calendar
import java.util.TimeZone

// Pure date maths for alarms (no Android classes), so it can be unit tested on the JVM.
object AlarmTime {

    // Dayekup weekday numbering: 0 = Mon ... 6 = Sun.
    fun dayekupDay(calendar: Calendar): Int = (calendar.get(Calendar.DAY_OF_WEEK) + 5) % 7

    // Next occurrence of [hour]:[minute] strictly after [now], optionally restricted to [repeatDays]
    // (empty = any day). The wall-clock time is rebuilt for every candidate day, so a daylight-saving
    // jump on one day never shifts the alarm on the following days.
    fun nextOccurrence(
        hour: Int,
        minute: Int,
        repeatDays: List<Int>,
        now: Long,
        timeZone: TimeZone = TimeZone.getDefault()
    ): Long? {
        for (i in 0 until 370) {
            val cal = Calendar.getInstance(timeZone).apply {
                timeInMillis = now
                add(Calendar.DAY_OF_YEAR, i)
                set(Calendar.HOUR_OF_DAY, hour)
                set(Calendar.MINUTE, minute)
                set(Calendar.SECOND, 0)
                set(Calendar.MILLISECOND, 0)
            }
            if (cal.timeInMillis > now && (repeatDays.isEmpty() || repeatDays.contains(dayekupDay(cal)))) {
                return cal.timeInMillis
            }
        }
        return null
    }

    // Next trigger strictly after [now] for a repeating alarm. The wall-clock time is [hour]:[minute]
    // when known (>= 0), otherwise taken from [previousTrigger]. Null for one-time alarms.
    fun nextRepeatTrigger(
        previousTrigger: Long,
        repeatDays: List<Int>,
        now: Long,
        hour: Int = -1,
        minute: Int = -1,
        timeZone: TimeZone = TimeZone.getDefault()
    ): Long? {
        if (repeatDays.isEmpty()) return null
        val previous = Calendar.getInstance(timeZone).apply { timeInMillis = previousTrigger }
        val h = if (hour >= 0) hour else previous.get(Calendar.HOUR_OF_DAY)
        val m = if (minute >= 0) minute else previous.get(Calendar.MINUTE)
        return nextOccurrence(h, m, repeatDays, now, timeZone)
    }
}
