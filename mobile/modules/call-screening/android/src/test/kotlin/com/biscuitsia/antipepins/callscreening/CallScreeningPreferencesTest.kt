package com.biscuitsia.antipepins.callscreening

import android.content.Context
import android.content.SharedPreferences
import org.junit.Before
import org.junit.Test
import org.mockito.Mockito
import org.mockito.kotlin.whenever
import org.mockito.kotlin.argumentCaptor
import org.mockito.kotlin.verify
import org.json.JSONArray
import kotlin.test.assertEquals
import kotlin.test.assertTrue
import kotlin.test.assertFalse

class CallScreeningPreferencesTest {

    private lateinit var mockContext: Context
    private lateinit var mockSharedPreferences: SharedPreferences
    private lateinit var mockEditor: SharedPreferences.Editor
    private lateinit var preferences: CallScreeningPreferences

    @Before
    fun setup() {
        mockContext = Mockito.mock(Context::class.java)
        mockSharedPreferences = Mockito.mock(SharedPreferences::class.java)
        mockEditor = Mockito.mock(SharedPreferences.Editor::class.java)

        whenever(mockContext.getSharedPreferences("anti_pepins_call_screening", Context.MODE_PRIVATE))
            .thenReturn(mockSharedPreferences)
        whenever(mockSharedPreferences.edit()).thenReturn(mockEditor)
        whenever(mockEditor.apply()).thenReturn(mockEditor)

        preferences = CallScreeningPreferences(mockContext)
    }

    @Test
    fun `test getWhitelist parses JSON correctly`() {
        val jsonArray = JSONArray(listOf("+33123456789", "+33987654321", "+33555555555"))
        whenever(mockSharedPreferences.getString("whitelist", "[]")).thenReturn(jsonArray.toString())

        val whitelist = preferences.getWhitelist()

        assertEquals(3, whitelist.size)
        assertTrue("+33123456789" in whitelist)
        assertTrue("+33987654321" in whitelist)
        assertTrue("+33555555555" in whitelist)
    }

    @Test
    fun `test getWhitelist returns empty set on invalid JSON`() {
        whenever(mockSharedPreferences.getString("whitelist", "[]")).thenReturn("invalid json")

        val whitelist = preferences.getWhitelist()

        assertTrue(whitelist.isEmpty())
    }

    @Test
    fun `test getWhitelist returns empty set on null`() {
        whenever(mockSharedPreferences.getString("whitelist", "[]")).thenReturn(null)

        val whitelist = preferences.getWhitelist()

        assertTrue(whitelist.isEmpty())
    }

    @Test
    fun `test getBlacklist parses JSON correctly`() {
        val jsonArray = JSONArray(listOf("+33111111111", "+33222222222"))
        whenever(mockSharedPreferences.getString("blacklist", "[]")).thenReturn(jsonArray.toString())

        val blacklist = preferences.getBlacklist()

        assertEquals(2, blacklist.size)
        assertTrue("+33111111111" in blacklist)
        assertTrue("+33222222222" in blacklist)
    }

    @Test
    fun `test getBlacklist returns empty set on invalid JSON`() {
        whenever(mockSharedPreferences.getString("blacklist", "[]")).thenReturn("not valid")

        val blacklist = preferences.getBlacklist()

        assertTrue(blacklist.isEmpty())
    }

    @Test
    fun `test setWhitelist saves correctly`() {
        val numbers = setOf("+33100000000", "+33200000000")
        val captor = argumentCaptor<String>()

        preferences.setWhitelist(numbers)

        verify(mockEditor).putString("whitelist", captor.capture())
        val savedJson = captor.firstValue
        val savedArray = JSONArray(savedJson)
        assertEquals(2, savedArray.length())
        assertTrue(savedArray.get(0) in numbers)
        assertTrue(savedArray.get(1) in numbers)
    }

    @Test
    fun `test setBlacklist saves correctly`() {
        val numbers = setOf("+33300000000", "+33400000000", "+33500000000")
        val captor = argumentCaptor<String>()

        preferences.setBlacklist(numbers)

        verify(mockEditor).putString("blacklist", captor.capture())
        val savedJson = captor.firstValue
        val savedArray = JSONArray(savedJson)
        assertEquals(3, savedArray.length())
    }

    @Test
    fun `test getBlockedCallLog parses JSON correctly`() {
        val blockedCalls = listOf(
            mapOf("number" to "+33600000000", "timestamp" to 1234567890L, "reason" to "arcep_prefix"),
            mapOf("number" to "+33700000000", "timestamp" to 1234567891L, "reason" to "blacklist")
        )
        val jsonArray = JSONArray()
        blockedCalls.forEach { call ->
            jsonArray.put(
                org.json.JSONObject().apply {
                    put("number", call["number"])
                    put("timestamp", call["timestamp"])
                    put("reason", call["reason"])
                }
            )
        }
        whenever(mockSharedPreferences.getString("blocked_call_log", "[]")).thenReturn(jsonArray.toString())

        val log = preferences.getBlockedCallLog()

        assertEquals(2, log.size)
        assertEquals("+33600000000", log[0].number)
        assertEquals("arcep_prefix", log[0].reason)
        assertEquals("+33700000000", log[1].number)
        assertEquals("blacklist", log[1].reason)
    }

    @Test
    fun `test getBlockedCallLog returns empty list on invalid JSON`() {
        whenever(mockSharedPreferences.getString("blocked_call_log", "[]")).thenReturn("bad json")

        val log = preferences.getBlockedCallLog()

        assertTrue(log.isEmpty())
    }

    @Test
    fun `test addBlockedCallToLog adds entry and respects FIFO 500 limit`() {
        // Simuler un log existant avec 499 entrées
        val existingCalls = mutableListOf<CallScreeningPreferences.BlockedCall>()
        for (i in 1..499) {
            existingCalls.add(CallScreeningPreferences.BlockedCall("+33${i}", i.toLong(), "arcep_prefix"))
        }

        // Construire le JSON existant
        val existingJson = JSONArray()
        existingCalls.forEach { call ->
            existingJson.put(
                org.json.JSONObject().apply {
                    put("number", call.number)
                    put("timestamp", call.timestamp)
                    put("reason", call.reason)
                }
            )
        }
        whenever(mockSharedPreferences.getString("blocked_call_log", "[]")).thenReturn(existingJson.toString())

        // Ajouter une nouvelle entrée
        val newCall = CallScreeningPreferences.BlockedCall("+33999999999", 9999999999L, "blacklist")
        preferences.addBlockedCallToLog(newCall)

        // Vérifier que le log a 500 entrées max
        val captor = argumentCaptor<String>()
        verify(mockEditor).putString("blocked_call_log", captor.capture())
        val savedJson = captor.firstValue
        val savedArray = JSONArray(savedJson)
        assertEquals(500, savedArray.length())
        // La nouvelle entrée doit être en première position (plus récent d'abord)
        val firstEntry = savedArray.getJSONObject(0)
        assertEquals("+33999999999", firstEntry.getString("number"))
    }

    @Test
    fun `test clearBlockedCallLog removes the preference`() {
        preferences.clearBlockedCallLog()
        verify(mockEditor).remove("blocked_call_log")
    }

    @Test
    fun `test enabled property getter and setter`() {
        whenever(mockSharedPreferences.getBoolean("enabled", false)).thenReturn(true)
        assertTrue(preferences.enabled)

        preferences.enabled = false
        verify(mockEditor).putBoolean("enabled", false)
    }

    @Test
    fun `test blockArcep property getter and setter`() {
        whenever(mockSharedPreferences.getBoolean("block_arcep", true)).thenReturn(false)
        assertFalse(preferences.blockArcep)

        preferences.blockArcep = true
        verify(mockEditor).putBoolean("block_arcep", true)
    }

    @Test
    fun `test blockBlacklist property getter and setter`() {
        whenever(mockSharedPreferences.getBoolean("block_blacklist", true)).thenReturn(false)
        assertFalse(preferences.blockBlacklist)

        preferences.blockBlacklist = true
        verify(mockEditor).putBoolean("block_blacklist", true)
    }
}
