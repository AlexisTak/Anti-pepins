package com.biscuitsia.antipepins.callscreening

import android.content.Context
import android.content.SharedPreferences
import android.net.Uri
import android.os.Build
import android.telecom.Call
import android.telecom.CallScreeningService
import org.junit.Before
import org.junit.Test
import org.junit.runner.RunWith
import org.mockito.Mockito
import org.mockito.kotlin.whenever
import org.mockito.kotlin.argumentCaptor
import org.mockito.kotlin.verify
import org.mockito.kotlin.eq
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config
import kotlin.test.assertEquals
import kotlin.test.assertTrue
import kotlin.test.assertFalse

@RunWith(RobolectricTestRunner::class)
@Config(sdk = [Build.VERSION_CODES.Q])
class AntiPepinsCallScreeningServiceTest {

    private lateinit var service: AntiPepinsCallScreeningService
    private lateinit var mockContext: Context
    private lateinit var mockSharedPreferences: SharedPreferences
    private lateinit var mockEditor: SharedPreferences.Editor
    private lateinit var mockCallDetails: Call.Details
    private lateinit var mockHandle: Uri

    @Before
    fun setup() {
        service = Mockito.spy(AntiPepinsCallScreeningService::class.java)
        mockContext = Mockito.mock(Context::class.java)
        mockSharedPreferences = Mockito.mock(SharedPreferences::class.java)
        mockEditor = Mockito.mock(SharedPreferences.Editor::class.java)
        mockCallDetails = Mockito.mock(Call.Details::class.java)
        mockHandle = Mockito.mock(Uri::class.java)

        whenever(mockContext.getSharedPreferences("anti_pepins_call_screening", Context.MODE_PRIVATE))
            .thenReturn(mockSharedPreferences)
        whenever(mockSharedPreferences.edit()).thenReturn(mockEditor)
        whenever(mockEditor.apply()).thenReturn(mockEditor)
        whenever(mockHandle.schemeSpecificPart).thenReturn("+33612345678")
        whenever(mockCallDetails.handle).thenReturn(mockHandle)

        // Injecter le mock context via reflection
        val contextField = service.javaClass.getDeclaredField("mockContextForTest")
        contextField.isAccessible = true
        contextField.set(service, mockContext)
    }

    @Test
    fun `test shouldBlock returns false when disabled`() {
        whenever(mockSharedPreferences.getBoolean("enabled", false)).thenReturn(false)

        val (block, reason) = service.shouldBlockForTest("+33612345678")

        assertFalse(block)
        assertEquals("", reason)
    }

    @Test
    fun `test shouldBlock returns false for whitelisted number`() {
        whenever(mockSharedPreferences.getBoolean("enabled", false)).thenReturn(true)
        val whitelistJson = org.json.JSONArray(listOf("+33612345678")).toString()
        whenever(mockSharedPreferences.getString("whitelist", "[]")).thenReturn(whitelistJson)

        val (block, reason) = service.shouldBlockForTest("+33612345678")

        assertFalse(block)
        assertEquals("", reason)
    }

    @Test
    fun `test shouldBlock returns true for ARCEP prefix`() {
        whenever(mockSharedPreferences.getBoolean("enabled", false)).thenReturn(true)
        whenever(mockSharedPreferences.getBoolean("block_arcep", true)).thenReturn(true)
        whenever(mockSharedPreferences.getString("whitelist", "[]")).thenReturn("[]")
        whenever(mockSharedPreferences.getBoolean("block_blacklist", true)).thenReturn(false)

        val (block, reason) = service.shouldBlockForTest("+33162000000")

        assertTrue(block)
        assertEquals("arcep_prefix", reason)
    }

    @Test
    fun `test shouldBlock returns true for blacklisted number`() {
        whenever(mockSharedPreferences.getBoolean("enabled", false)).thenReturn(true)
        whenever(mockSharedPreferences.getBoolean("block_arcep", true)).thenReturn(false)
        whenever(mockSharedPreferences.getString("whitelist", "[]")).thenReturn("[]")
        val blacklistJson = org.json.JSONArray(listOf("+33999888777")).toString()
        whenever(mockSharedPreferences.getString("blacklist", "[]")).thenReturn(blacklistJson)
        whenever(mockSharedPreferences.getBoolean("block_blacklist", true)).thenReturn(true)

        val (block, reason) = service.shouldBlockForTest("+33999888777")

        assertTrue(block)
        assertEquals("blacklist", reason)
    }

    @Test
    fun `test shouldBlock returns false for non-matching number`() {
        whenever(mockSharedPreferences.getBoolean("enabled", false)).thenReturn(true)
        whenever(mockSharedPreferences.getBoolean("block_arcep", true)).thenReturn(true)
        whenever(mockSharedPreferences.getBoolean("block_blacklist", true)).thenReturn(true)
        whenever(mockSharedPreferences.getString("whitelist", "[]")).thenReturn("[]")
        whenever(mockSharedPreferences.getString("blacklist", "[]")).thenReturn("[]")

        val (block, reason) = service.shouldBlockForTest("+33600112233")

        assertFalse(block)
        assertEquals("", reason)
    }

    @Test
    fun `test normalizePhoneNumber handles various formats`() {
        // Numéro avec espaces
        assertEquals("+33612345678", service.normalizePhoneNumberForTest("06 12 34 56 78"))
        // Numéro avec tirets
        assertEquals("+33612345678", service.normalizePhoneNumberForTest("06-12-34-56-78"))
        // Numéro avec points
        assertEquals("+33612345678", service.normalizePhoneNumberForTest("06.12.34.56.78"))
        // Numéro déjà en E.164
        assertEquals("+33612345678", service.normalizePhoneNumberForTest("+33612345678"))
        // Numéro avec indicatif international sans +
        assertEquals("+33612345678", service.normalizePhoneNumberForTest("33612345678"))
    }

    @Test
    fun `test all ARCEP prefixes are blocked`() {
        whenever(mockSharedPreferences.getBoolean("enabled", false)).thenReturn(true)
        whenever(mockSharedPreferences.getBoolean("block_arcep", true)).thenReturn(true)
        whenever(mockSharedPreferences.getBoolean("block_blacklist", true)).thenReturn(false)
        whenever(mockSharedPreferences.getString("whitelist", "[]")).thenReturn("[]")

        val arcepPrefixes = listOf(
            "+33162", "+33163",
            "+33270", "+33271",
            "+33377", "+33378",
            "+33424", "+33425",
            "+33568", "+33569",
            "+33948", "+33949"
        )

        arcepPrefixes.forEach { prefix ->
            val testNumber = "$prefix${"0".repeat(5)}"
            val (block, reason) = service.shouldBlockForTest(testNumber)
            assertTrue(block, "Expected $testNumber to be blocked")
            assertEquals("arcep_prefix", reason)
        }
    }

    @Test
    fun `test allowCall returns correct CallResponse`() {
        val response = service.allowCallForTest()

        assertFalse(response.disallowCall)
        assertFalse(response.rejectCall)
        assertFalse(response.skipCallLog)
        assertFalse(response.skipNotification)
    }

    @Test
    fun `test blockCall returns correct CallResponse`() {
        val response = service.blockCallForTest()

        assertTrue(response.disallowCall)
        assertTrue(response.rejectCall)
        assertFalse(response.skipCallLog)
        assertTrue(response.skipNotification)
    }
}
