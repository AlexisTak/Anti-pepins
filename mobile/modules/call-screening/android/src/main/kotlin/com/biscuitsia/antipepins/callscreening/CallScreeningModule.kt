package com.biscuitsia.antipepins.callscreening

import android.app.Activity
import android.content.Intent
import android.os.Build
import android.telecom.TelecomManager
import androidx.annotation.RequiresApi
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import expo.modules.kotlin.promise.Promise

@RequiresApi(Build.VERSION_CODES.N)
class CallScreeningModule : Module() {

    private val prefs by lazy { CallScreeningPreferences(appContext.reactContext!!) }
    private var screeningRolePromise: Promise? = null
    private val REQUEST_CODE_SCREENING_ROLE = 1001

    override fun definition() = ModuleDefinition {
        Name("CallScreening")

        // Demander le rôle ROLE_CALL_SCREENING
        Function("requestScreeningRole") { promise: Promise ->
            if (Build.VERSION.SDK_INT < Build.VERSION_CODES.Q) {
                promise.reject("UNSUPPORTED", "Call screening requires Android 10+")
                return@Function
            }

            val roleManager = appContext.reactContext!!.getSystemService(TelecomManager::class.java)
                ?: run {
                    promise.reject("NO_TELECOM", "TelecomManager not available")
                    return@Function
                }

            if (roleManager.isRoleAvailable(TelecomManager.ROLE_CALL_SCREENING)) {
                val intent = roleManager.createRequestRoleIntent(TelecomManager.ROLE_CALL_SCREENING)
                screeningRolePromise = promise
                appContext.currentActivity?.startActivityForResult(intent, REQUEST_CODE_SCREENING_ROLE)
                // La promesse sera résolue dans onActivityResult
            } else {
                promise.reject("ROLE_NOT_AVAILABLE", "Call screening role not available on this device")
            }
        }

        // Vérifier si on a le rôle
        Function("hasScreeningRole") { promise: Promise ->
            if (Build.VERSION.SDK_INT < Build.VERSION_CODES.Q) {
                promise.resolve(false)
                return@Function
            }

            val roleManager = appContext.reactContext!!.getSystemService(TelecomManager::class.java)
            val hasRole = roleManager?.isRoleHeld(TelecomManager.ROLE_CALL_SCREENING) == true
            promise.resolve(hasRole)
        }

        // Get settings
        Function("getSettings") { promise: Promise ->
            promise.resolve(mapOf(
                "enabled" to prefs.enabled,
                "blockArcep" to prefs.blockArcep,
                "blockBlacklist" to prefs.blockBlacklist
            ))
        }

        // Set settings
        Function("setSettings") { settings: Map<String, Any>, promise: Promise ->
            if (settings.containsKey("enabled")) {
                val value = settings["enabled"]
                if (value is Boolean) prefs.enabled = value
            }
            if (settings.containsKey("blockArcep")) {
                val value = settings["blockArcep"]
                if (value is Boolean) prefs.blockArcep = value
            }
            if (settings.containsKey("blockBlacklist")) {
                val value = settings["blockBlacklist"]
                if (value is Boolean) prefs.blockBlacklist = value
            }
            promise.resolve(true)
        }

        // Get blocked call log
        Function("getBlockedCallLog") { promise: Promise ->
            val log = prefs.getBlockedCallLog().map { call ->
                mapOf(
                    "number" to call.number,
                    "timestamp" to call.timestamp,
                    "reason" to call.reason
                )
            }
            promise.resolve(log)
        }

        // Clear blocked call log
        Function("clearBlockedCallLog") { promise: Promise ->
            prefs.clearBlockedCallLog()
            promise.resolve(true)
        }

        // Add to whitelist
        Function("addToWhitelist") { number: String, promise: Promise ->
            val current = prefs.getWhitelist().toMutableSet()
            current.add(number)
            prefs.setWhitelist(current)
            promise.resolve(true)
        }

        // Remove from whitelist
        Function("removeFromWhitelist") { number: String, promise: Promise ->
            val current = prefs.getWhitelist().toMutableSet()
            current.remove(number)
            prefs.setWhitelist(current)
            promise.resolve(true)
        }

        // Get whitelist
        Function("getWhitelist") { promise: Promise ->
            promise.resolve(prefs.getWhitelist().toList())
        }

        // Set blacklist (from sync)
        Function("setBlacklist") { numbers: List<String>, promise: Promise ->
            prefs.setBlacklist(numbers.toSet())
            promise.resolve(true)
        }

        // Handle activity result for requestScreeningRole
        OnActivityResult { requestCode, resultCode, data ->
            if (requestCode == REQUEST_CODE_SCREENING_ROLE) {
                when (resultCode) {
                    Activity.RESULT_OK -> {
                        screeningRolePromise?.resolve(true)
                        screeningRolePromise = null
                    }
                    Activity.RESULT_CANCELED -> {
                        screeningRolePromise?.reject("USER_CANCELLED", "User declined the call screening role")
                        screeningRolePromise = null
                    }
                    else -> {
                        screeningRolePromise?.reject("UNKNOWN_RESULT", "Unknown result code: $resultCode")
                        screeningRolePromise = null
                    }
                }
            }
        }
    }
}
