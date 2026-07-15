package com.biscuitsia.antipepins.callscreening

import android.content.Context
import android.content.SharedPreferences
import org.json.JSONArray
import org.json.JSONException

class CallScreeningPreferences(context: Context) {
    private val prefs: SharedPreferences = context.getSharedPreferences(
        "anti_pepins_call_screening",
        Context.MODE_PRIVATE
    )

    var enabled: Boolean
        get() = prefs.getBoolean("enabled", false)
        set(value) = prefs.edit().putBoolean("enabled", value).apply()

    var blockArcep: Boolean
        get() = prefs.getBoolean("block_arcep", true)
        set(value) = prefs.edit().putBoolean("block_arcep", value).apply()

    var blockBlacklist: Boolean
        get() = prefs.getBoolean("block_blacklist", true)
        set(value) = prefs.edit().putBoolean("block_blacklist", value).apply()

    fun getWhitelist(): Set<String> {
        val json = prefs.getString("whitelist", "[]") ?: "[]"
        return try {
            JSONArray(json).length().let { count ->
                (0 until count).map { JSONArray(json).getString(it) }.toSet()
            }
        } catch (e: JSONException) {
            emptySet()
        }
    }

    fun setWhitelist(numbers: Set<String>) {
        val json = JSONArray(numbers).toString()
        prefs.edit().putString("whitelist", json).apply()
    }

    fun getBlacklist(): Set<String> {
        val json = prefs.getString("blacklist", "[]") ?: "[]"
        return try {
            JSONArray(json).length().let { count ->
                (0 until count).map { JSONArray(json).getString(it) }.toSet()
            }
        } catch (e: JSONException) {
            emptySet()
        }
    }

    fun setBlacklist(numbers: Set<String>) {
        val json = JSONArray(numbers).toString()
        prefs.edit().putString("blacklist", json).apply()
    }

    data class BlockedCall(
        val number: String,
        val timestamp: Long,
        val reason: String // "arcep_prefix" | "blacklist"
    )

    fun getBlockedCallLog(): List<BlockedCall> {
        val json = prefs.getString("blocked_call_log", "[]") ?: "[]"
        return try {
            JSONArray(json).let { arr ->
                (0 until arr.length()).map { i ->
                    val obj = arr.getJSONObject(i)
                    BlockedCall(
                        number = obj.getString("number"),
                        timestamp = obj.getLong("timestamp"),
                        reason = obj.getString("reason")
                    )
                }
            }
        } catch (e: JSONException) {
            emptyList()
        }
    }

    fun addBlockedCallToLog(call: BlockedCall) {
        val current = getBlockedCallLog().toMutableList()
        current.add(0, call) // newest first
        while (current.size > 500) current.removeAt(current.lastIndex)

        val json = JSONArray().apply {
            current.forEach { call ->
                put(org.json.JSONObject().apply {
                    put("number", call.number)
                    put("timestamp", call.timestamp)
                    put("reason", call.reason)
                })
            }
        }.toString()
        prefs.edit().putString("blocked_call_log", json).apply()
    }

    fun clearBlockedCallLog() {
        prefs.edit().remove("blocked_call_log").apply()
    }
}
