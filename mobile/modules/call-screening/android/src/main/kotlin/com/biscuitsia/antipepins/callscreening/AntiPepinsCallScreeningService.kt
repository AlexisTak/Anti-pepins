package com.biscuitsia.antipepins.callscreening

import android.content.Context
import android.os.Build
import android.telecom.Call
import android.telecom.CallScreeningService
import androidx.annotation.RequiresApi
import androidx.annotation.VisibleForTesting

@RequiresApi(Build.VERSION_CODES.N)
class AntiPepinsCallScreeningService : CallScreeningService() {

    // Permet l'injection d'un mock context pour les tests
    @VisibleForTesting
    internal var mockContextForTest: Context? = null
    private val prefs by lazy { CallScreeningPreferences(mockContextForTest ?: this) }

    // Préfixes ARCEP en E.164 (France +33)
    private val arcepPrefixes = listOf(
        "+33162", "+33163",
        "+33270", "+33271",
        "+33377", "+33378",
        "+33424", "+33425",
        "+33568", "+33569",
        "+33948", "+33949"
    )

    override fun onScreenCall(callDetails: Call.Details) {
        try {
            val phoneNumber = callDetails.handle?.schemeSpecificPart ?: run {
                // Numéro masqué/inconnu → laisser passer
                respondToCall(callDetails, allowCall())
                return
            }

            // Normaliser en E.164 (supprimer espaces, tirets, points)
            val normalized = phoneNumber
                .replace("[\\s\\-.]".toRegex(), "")
                .let {
                    if (it.startsWith("0") && it.length == 10) "+33${it.substring(1)}"
                    else if (!it.startsWith("+")) "+$it"
                    else it
                }

            // Décision
            val (block, reason) = shouldBlock(normalized)

            if (block) {
                respondToCall(callDetails, blockCall())
                prefs.addBlockedCallToLog(
                    CallScreeningPreferences.BlockedCall(
                        number = normalized,
                        timestamp = System.currentTimeMillis(),
                        reason = reason
                    )
                )
            } else {
                respondToCall(callDetails, allowCall())
            }
        } catch (e: Exception) {
            // En cas d'erreur, toujours laisser passer (jamais bloquer par accident)
            respondToCall(callDetails, allowCall())
        }
    }

    @VisibleForTesting
    internal fun shouldBlockForTest(number: String): Pair<Boolean, String> = shouldBlock(number)

    private fun shouldBlock(number: String): Pair<Boolean, String> {
        // Protection désactivée → laisser passer
        if (!prefs.enabled) return false to ""

        // Liste blanche prioritaire
        if (number in prefs.getWhitelist()) return false to ""

        // Préfixes ARCEP
        if (prefs.blockArcep) {
            if (arcepPrefixes.any { prefix -> number.startsWith(prefix) }) {
                return true to "arcep_prefix"
            }
        }

        // Blacklist
        if (prefs.blockBlacklist) {
            if (number in prefs.getBlacklist()) {
                return true to "blacklist"
            }
        }

        return false to ""
    }

    @VisibleForTesting
    internal fun normalizePhoneNumberForTest(phoneNumber: String): String {
        return phoneNumber
            .replace("[\\s\\-.]".toRegex(), "")
            .let {
                if (it.startsWith("0") && it.length == 10) "+33${it.substring(1)}"
                else if (!it.startsWith("+")) "+$it"
                else it
            }
    }

    @VisibleForTesting
    internal fun allowCallForTest(): CallResponse = allowCall()

    private fun allowCall(): CallResponse {
        return CallResponse.Builder()
            .setDisallowCall(false)
            .setRejectCall(false)
            .setSkipCallLog(false)
            .setSkipNotification(false)
            .build()
    }

    @VisibleForTesting
    internal fun blockCallForTest(): CallResponse = blockCall()

    private fun blockCall(): CallResponse {
        return CallResponse.Builder()
            .setDisallowCall(true)
            .setRejectCall(true)
            .setSkipCallLog(false)
            .setSkipNotification(true) // rejet silencieux
            .build()
    }
}
