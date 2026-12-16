package com.dayekup.alarm

import java.util.Calendar
import java.util.TimeZone
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Test

class AlarmTimeTest {
    private val ny = TimeZone.getTimeZone("America/New_York")

    private fun at(y: Int, mo: Int, d: Int, h: Int = 7, mi: Int = 0): Long =
        Calendar.getInstance(ny).apply {
            clear()
            set(y, mo - 1, d, h, mi, 0)
        }.timeInMillis

    private val everyDay = listOf(0, 1, 2, 3, 4, 5, 6)

    @Test
    fun oneTimeAlarmsDoNotRepeat() {
        assertNull(AlarmTime.nextRepeatTrigger(at(2026, 3, 9), emptyList(), at(2026, 3, 9), timeZone = ny))
    }

    @Test
    fun advancesToNextSelectedDay() {
        val rang = at(2026, 3, 9) // Monday
        assertEquals(at(2026, 3, 11), AlarmTime.nextRepeatTrigger(rang, listOf(0, 2), rang + 1000, timeZone = ny))
    }

    @Test
    fun wrapsSundayToMonday() {
        val rang = at(2026, 3, 15)
        assertEquals(at(2026, 3, 16), AlarmTime.nextRepeatTrigger(rang, listOf(6, 0), rang + 1000, timeZone = ny))
    }

    @Test
    fun crossesMonthAndYearEdges() {
        val feb = at(2026, 2, 28)
        assertEquals(at(2026, 3, 1), AlarmTime.nextRepeatTrigger(feb, listOf(5, 6), feb + 1000, timeZone = ny))
        val dec = at(2026, 12, 31)
        assertEquals(at(2027, 1, 1), AlarmTime.nextRepeatTrigger(dec, listOf(3, 4), dec + 1000, timeZone = ny))
    }

    @Test
    fun midnightAlarmAdvancesOneDay() {
        val rang = at(2026, 3, 9, 0, 0)
        assertEquals(at(2026, 3, 10, 0, 0), AlarmTime.nextRepeatTrigger(rang, everyDay, rang + 1000, timeZone = ny))
    }

    @Test
    fun keepsWallClockAcrossSpringForward() {
        val rang = at(2026, 3, 7)
        val next = AlarmTime.nextRepeatTrigger(rang, everyDay, rang + 1000, timeZone = ny)
        assertEquals(at(2026, 3, 8), next) // 23 real hours later, still 07:00
    }

    @Test
    fun keepsWallClockAcrossFallBack() {
        val rang = at(2026, 10, 31)
        assertEquals(at(2026, 11, 1), AlarmTime.nextRepeatTrigger(rang, everyDay, rang + 1000, timeZone = ny))
    }

    @Test
    fun doesNotDriftAfterTheSpringForwardGap() {
        // 02:30 does not exist on 8 Mar 2026 (rings 03:30); the next day goes back to 02:30.
        val rangInGap = at(2026, 3, 8, 3, 30)
        assertEquals(
            at(2026, 3, 9, 2, 30),
            AlarmTime.nextRepeatTrigger(rangInGap, everyDay, rangInGap + 1000, 2, 30, ny)
        )
    }

    @Test
    fun rearmAfterLongDowntimeNeverReturnsThePast() {
        val rang = at(2026, 3, 2)
        val now = at(2026, 3, 12, 12, 0)
        assertEquals(at(2026, 3, 13), AlarmTime.nextRepeatTrigger(rang, listOf(0, 4), now, timeZone = ny))
    }

    @Test
    fun timezoneChangeKeepsWallClockTime() {
        // 07:00 daily alarm; the phone moves to London: next ring is 07:00 London time.
        val london = TimeZone.getTimeZone("Europe/London")
        val now = Calendar.getInstance(london).apply { clear(); set(2026, 5, 10, 8, 0, 0) }.timeInMillis
        val expected = Calendar.getInstance(london).apply { clear(); set(2026, 5, 11, 7, 0, 0) }.timeInMillis
        assertEquals(expected, AlarmTime.nextOccurrence(7, 0, everyDay, now, london))
    }
}
