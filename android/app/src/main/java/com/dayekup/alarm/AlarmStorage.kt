package com.dayekup.alarm

import android.content.Context
import android.content.SharedPreferences
import android.os.UserManager
import org.json.JSONArray
import org.json.JSONObject

data class StoredAlarm(
    val id: String,
    val triggerTime: Long,
    val title: String,
    val soundUri: String? = null,
    val vibrate: Boolean = true,
    val repeatDays: List<Int> = emptyList(),
    // Wall-clock time the user chose (24h). -1 = unknown (alarms saved by an older version).
    val hour: Int = -1,
    val minute: Int = -1
)

// The alarm that is ringing right now. Survives process death so the ring can be resumed.
data class RingingState(
    val alarmId: String,
    val title: String,
    val soundUri: String?,
    val vibrate: Boolean
)

object AlarmStorage {
    private const val PREF_NAME = "DayekupAlarms"
    private const val KEY_ALARMS = "active_alarms"
    private const val KEY_RINGING = "ringing_alarm"

    // Stored in device-protected storage so alarms can be re-armed and can ring after a reboot
    // before the user has unlocked the phone for the first time.
    private fun getPrefs(context: Context): SharedPreferences {
        val deviceContext = context.createDeviceProtectedStorageContext()
        try {
            val unlocked = (context.getSystemService(Context.USER_SERVICE) as? UserManager)?.isUserUnlocked ?: true
            if (unlocked) deviceContext.moveSharedPreferencesFrom(context, PREF_NAME)
        } catch (e: Exception) {
            CrashLog.record(e, "alarm prefs migration")
        }
        return deviceContext.getSharedPreferences(PREF_NAME, Context.MODE_PRIVATE)
    }

    @Synchronized
    fun saveAlarm(context: Context, alarm: StoredAlarm) {
        val alarms = getAllAlarms(context).toMutableList()
        alarms.removeAll { it.id == alarm.id }
        alarms.add(alarm)
        saveList(context, alarms)
    }

    @Synchronized
    fun removeAlarm(context: Context, alarmId: String) {
        val alarms = getAllAlarms(context).toMutableList()
        alarms.removeAll { it.id == alarmId }
        saveList(context, alarms)
    }

    fun getAlarm(context: Context, alarmId: String): StoredAlarm? =
        getAllAlarms(context).firstOrNull { it.id == alarmId }

    @Synchronized
    fun getAllAlarms(context: Context): List<StoredAlarm> {
        val jsonString = getPrefs(context).getString(KEY_ALARMS, null) ?: return emptyList()
        val result = mutableListOf<StoredAlarm>()
        try {
            val jsonArray = JSONArray(jsonString)
            for (i in 0 until jsonArray.length()) {
                val obj = jsonArray.getJSONObject(i)
                result.add(
                    StoredAlarm(
                        id = obj.getString("id"),
                        triggerTime = obj.getLong("triggerTime"),
                        title = obj.optString("title", "Dayekup Wake Up"),
                        soundUri = if (obj.has("soundUri") && !obj.isNull("soundUri")) obj.getString("soundUri") else null,
                        vibrate = obj.optBoolean("vibrate", true),
                        repeatDays = obj.optJSONArray("repeatDays")?.let { arr ->
                            (0 until arr.length()).map { arr.getInt(it) }
                        } ?: emptyList(),
                        hour = obj.optInt("hour", -1),
                        minute = obj.optInt("minute", -1)
                    )
                )
            }
        } catch (e: Exception) {
            CrashLog.record(e, "alarm storage parse")
        }
        return result
    }

    private fun saveList(context: Context, list: List<StoredAlarm>) {
        val jsonArray = JSONArray()
        for (item in list) {
            val obj = JSONObject()
            obj.put("id", item.id)
            obj.put("triggerTime", item.triggerTime)
            obj.put("title", item.title)
            if (item.soundUri != null) {
                obj.put("soundUri", item.soundUri)
            }
            obj.put("vibrate", item.vibrate)
            obj.put("repeatDays", JSONArray(item.repeatDays))
            obj.put("hour", item.hour)
            obj.put("minute", item.minute)
            jsonArray.put(obj)
        }
        // commit(): the receiver may be killed right after it returns, so write synchronously.
        getPrefs(context).edit().putString(KEY_ALARMS, jsonArray.toString()).commit()
    }

    @Synchronized
    fun setRinging(context: Context, state: RingingState) {
        val obj = JSONObject()
            .put("alarmId", state.alarmId)
            .put("title", state.title)
            .put("vibrate", state.vibrate)
        if (state.soundUri != null) obj.put("soundUri", state.soundUri)
        getPrefs(context).edit().putString(KEY_RINGING, obj.toString()).commit()
    }

    @Synchronized
    fun getRinging(context: Context): RingingState? {
        val json = getPrefs(context).getString(KEY_RINGING, null) ?: return null
        return try {
            val obj = JSONObject(json)
            RingingState(
                alarmId = obj.getString("alarmId"),
                title = obj.optString("title", "Dayekup Wake Up"),
                soundUri = if (obj.has("soundUri") && !obj.isNull("soundUri")) obj.getString("soundUri") else null,
                vibrate = obj.optBoolean("vibrate", true)
            )
        } catch (e: Exception) {
            CrashLog.record(e, "ringing state parse")
            null
        }
    }

    @Synchronized
    fun clearRinging(context: Context) {
        getPrefs(context).edit().remove(KEY_RINGING).commit()
    }
}
