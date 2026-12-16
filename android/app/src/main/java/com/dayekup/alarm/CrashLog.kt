package com.dayekup.alarm

import android.content.Context
import android.util.Log
import com.google.firebase.crashlytics.FirebaseCrashlytics
import java.util.UUID

// Single place for native breadcrumbs and non-fatal errors on the alarm path. Everything is
// forwarded to Crashlytics when Firebase is configured (google-services.json present); without it
// the calls only go to logcat. Never log personal data: only ids, counts and error types.
object CrashLog {
    private const val TAG = "Dayekup"
    private const val PREFS = "DayekupCrash"
    private const val KEY_ANON_ID = "anonymous_id"

    private val crashlytics: FirebaseCrashlytics? by lazy {
        try {
            FirebaseCrashlytics.getInstance()
        } catch (_: Throwable) {
            null // Firebase is not configured in this build
        }
    }

    // Random id generated on this device. It identifies a crash-prone install, not a person.
    fun init(context: Context) {
        try {
            val prefs = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
            val id = prefs.getString(KEY_ANON_ID, null)
                ?: UUID.randomUUID().toString().also { prefs.edit().putString(KEY_ANON_ID, it).apply() }
            crashlytics?.setUserId(id)
        } catch (e: Throwable) {
            Log.w(TAG, "crash log init failed", e)
        }
    }

    fun log(message: String) {
        Log.i(TAG, message)
        try {
            crashlytics?.log(message)
        } catch (_: Throwable) {
        }
    }

    fun record(error: Throwable, context: String) {
        Log.e(TAG, context, error)
        try {
            crashlytics?.log(context)
            crashlytics?.recordException(error)
        } catch (_: Throwable) {
        }
    }
}
