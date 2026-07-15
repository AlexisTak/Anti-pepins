package com.biscuitsia.antipepins.callscreening

import android.os.Build
import android.telecom.TelecomManager
import androidx.annotation.RequiresApi
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import expo.modules.kotlin.promise.Promise

@RequiresApi(Build.VERSION_CODES.N)
class CallScreeningModule : Module() {

    private val prefs by lazy { CallScreeningPreferences(appContext.reactContext!!) }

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
                appContext.currentActivity?.startActivityForResult(intent, 1001)
                // Le résultat est géré dans onActivityResult — on résout plus tard
                promise.resolve("PENDING")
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
            if (settings.containsKey("enabled")) prefs.enabled = settings["enabled"] as Boolean
            if (settings.containsKey("blockArcep")) prefs.blockArcep = settings["blockArcep"] as Boolean
            if (settings.containsKey("blockBlacklist")) prefs.blockBlacklist = settings["blockBlacklist"] as Boolean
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
    }
}
