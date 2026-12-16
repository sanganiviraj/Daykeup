package com.dayekup.alarm

import android.content.Context
import android.os.PowerManager

// One CPU lock and one screen lock for the whole alarm path. Both are non-reference-counted, always
// have a timeout, and are released together, so nothing can leak or be held past its need.
object AlarmWakeLocks {
    private var cpuLock: PowerManager.WakeLock? = null
    private var screenLock: PowerManager.WakeLock? = null

    @Synchronized
    fun acquireCpu(context: Context, timeoutMs: Long) {
        try {
            val lock = cpuLock ?: (context.getSystemService(Context.POWER_SERVICE) as? PowerManager)
                ?.newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "Dayekup:AlarmCpu")
                ?.apply { setReferenceCounted(false) }
                ?: return
            cpuLock = lock
            lock.acquire(timeoutMs)
        } catch (e: Exception) {
            CrashLog.record(e, "wakelock cpu")
        }
    }

    @Synchronized
    fun acquireScreen(context: Context, timeoutMs: Long) {
        try {
            @Suppress("DEPRECATION")
            val lock = screenLock ?: (context.getSystemService(Context.POWER_SERVICE) as? PowerManager)
                ?.newWakeLock(
                    PowerManager.SCREEN_BRIGHT_WAKE_LOCK or PowerManager.ACQUIRE_CAUSES_WAKEUP,
                    "Dayekup:AlarmScreen"
                )?.apply { setReferenceCounted(false) }
                ?: return
            screenLock = lock
            lock.acquire(timeoutMs)
        } catch (e: Exception) {
            CrashLog.record(e, "wakelock screen")
        }
    }

    @Synchronized
    fun releaseAll() {
        for (lock in listOf(cpuLock, screenLock)) {
            try {
                if (lock?.isHeld == true) lock.release()
            } catch (e: Exception) {
                CrashLog.record(e, "wakelock release")
            }
        }
    }
}
