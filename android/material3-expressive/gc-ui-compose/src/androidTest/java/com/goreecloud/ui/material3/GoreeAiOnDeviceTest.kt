package com.goreecloud.ui.material3

import android.content.Context
import androidx.test.ext.junit.runners.AndroidJUnit4
import androidx.test.platform.app.InstrumentationRegistry
import com.goreecloud.ui.material3.GoreeAiProvider.OpenRouter
import java.security.KeyStore
import kotlinx.coroutines.runBlocking
import org.junit.After
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNotEquals
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Before
import org.junit.Test
import org.junit.runner.RunWith

/** Android's real key storage and files. Every key here is made up. */
@RunWith(AndroidJUnit4::class)
class GoreeAiOnDeviceTest {
    private val key = "sk-or-v1-made-up-device-key"
    private val context: Context = InstrumentationRegistry.getInstrumentation().targetContext
    private val vault = KeystoreAiVault(context, "goree_ai_test")
    private val keyStore = KeyStore.getInstance("AndroidKeyStore").apply { load(null) }

    @Before @After fun empty() = vault.clear()

    private fun reopen() = runBlocking { GoreeAi(KeystoreAiVault(context, "goree_ai_test")).also { it.load() } }

    @Test fun aSavedKeyIsEncryptedOutsideBackupsAndSurvivesReopening() = runBlocking {
        assertTrue(reopen().saveOpenRouter(key))
        assertEquals(context.noBackupFilesDir, vault.path.parentFile)
        assertFalse(key in vault.path.readText(Charsets.ISO_8859_1))
        assertNull("Android must not hand out the encryption key", keyStore.getKey(vault.alias, null).encoded)
        val everywhere = context.dataDir.walk().filter { it.isFile }.filter { key in it.readText(Charsets.ISO_8859_1) }.toList()
        assertTrue("Found in $everywhere", everywhere.isEmpty())
        assertEquals(key, reopen().access()!!.secret)
    }

    @Test fun savingTheSameKeyTwiceLooksDifferentEachTime() = runBlocking {
        reopen().saveOpenRouter(key)
        val first = vault.path.readBytes().toList()
        reopen().saveOpenRouter(key)
        assertNotEquals(first, vault.path.readBytes().toList())
    }

    @Test fun aChangedFileIsRefused() = runBlocking {
        reopen().saveOpenRouter(key)
        val changed = vault.path.readBytes().also { it[it.size / 2] = (it[it.size / 2].toInt() xor 1).toByte() }
        for (bytes in listOf(changed, changed.copyOf(5), ByteArray(0))) {
            vault.path.writeBytes(bytes)
            val ai = reopen()
            assertTrue(ai.state.mustEnterAgain)
            assertNull(ai.access())
        }
    }

    @Test fun aMissingEncryptionKeyAsksAgainAndRecovers() = runBlocking {
        reopen().saveOpenRouter(key)
        keyStore.deleteEntry(vault.alias)
        val ai = reopen()
        assertTrue(ai.state.mustEnterAgain)
        assertTrue(ai.saveOpenRouter(key))
        assertEquals(OpenRouter, reopen().state.chosen)
    }

    @Test fun removingTheLastConnectionLeavesNothingBehind() = runBlocking {
        val ai = reopen()
        ai.saveOpenRouter(key)
        assertTrue(ai.remove(OpenRouter))
        assertFalse(vault.path.exists())
        assertFalse(keyStore.containsAlias(vault.alias))
    }

    @Test fun accountsNeverSeeOrLoseEachOthersDetails() = runBlocking {
        val names = listOf("testone", "testtwo")
        fun vaults() = names.map { KeystoreAiVault(context, aiVaultName(it)) }
        try {
            reopen().saveOpenRouter(key)
            names.forEach { assertTrue(GoreeAi.open(context, it).saveOpenRouter("$key-$it")) }
            names.forEach { assertEquals("$key-$it", GoreeAi.open(context, it).access()!!.secret) }
            assertTrue(GoreeAi.open(context, "testone").remove(OpenRouter))
            assertNull(GoreeAi.open(context, "testone").access())
            assertEquals("$key-testtwo", GoreeAi.open(context, "testtwo").access()!!.secret)
            assertEquals(key, reopen().access()!!.secret)
        } finally { vaults().forEach { it.clear() } }
    }

    @Test fun androidsOwnReaderUnderstandsTheAnswer() {
        val works = openRouterCheck(200, """{"data":{"limit_remaining":74.5,"is_management_key":false}}""") as GoreeAiCheck.Works
        assertEquals(74.5, works.dollarsLeft!!, 0.0)
        assertNull((openRouterCheck(200, """{"data":{"limit_remaining":null}}""") as GoreeAiCheck.Works).dollarsLeft)
        assertEquals(GoreeAiCheck.TryLater, openRouterCheck(200, "<html>"))
    }
}
