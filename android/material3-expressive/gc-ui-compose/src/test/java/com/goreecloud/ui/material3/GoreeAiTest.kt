package com.goreecloud.ui.material3

import com.goreecloud.ui.material3.GoreeAiProvider.GoreeCloudAi
import com.goreecloud.ui.material3.GoreeAiProvider.OpenRouter
import java.io.IOException
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.runBlocking
import org.junit.Assert.assertArrayEquals
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test

private const val KEY = "sk-or-v1-made-up-key"
private const val TOKEN = "made-up-server-token"
private const val SERVER = "https://ai.example"

class GoreeAiTest {
    private class FakeVault(var saved: ByteArray? = null, var lost: Boolean = false, var broken: Boolean = false) : AiVault {
        override fun read(): ByteArray? = if (broken) throw IOException() else if (lost) throw AiVaultLost() else saved?.copyOf()
        override fun write(plain: ByteArray) { if (broken) throw IOException(); saved = plain.copyOf(); lost = false }
        override fun clear() { if (broken) throw IOException(); saved = null; lost = false }
    }

    private fun with(vault: FakeVault = FakeVault(), test: suspend (GoreeAi, FakeVault) -> Unit) = runBlocking {
        test(reopen(vault), vault)
    }

    private suspend fun reopen(vault: FakeVault) = GoreeAi(vault, Dispatchers.Unconfined).also { it.load() }

    @Test fun aiStartsOffWithNothingPreset() = with { ai, _ ->
        assertNull(ai.state.chosen)
        assertNull(ai.state.serverAddress)
        assertTrue(ai.state.saved.isEmpty())
        assertFalse(ai.state.mustEnterAgain)
        assertNull(ai.access())
    }

    @Test fun theFirstConnectionIsUsedAndASecondOneWaits() = with { ai, vault ->
        assertTrue(ai.saveOpenRouter(" $KEY\n"))
        assertTrue(ai.saveServer(SERVER, TOKEN))
        assertEquals(OpenRouter, ai.state.chosen)
        assertEquals(setOf(GoreeCloudAi, OpenRouter), ai.state.saved)
        val access = reopen(vault).access()!!
        assertEquals(listOf(OpenRouter, GoreeAi.OPENROUTER_ADDRESS, KEY), listOf(access.provider, access.address, access.secret))
    }

    @Test fun onlyThePersonSwitches() = with { ai, vault ->
        ai.saveOpenRouter(KEY)
        ai.saveServer(SERVER, TOKEN)
        assertTrue(ai.choose(GoreeCloudAi))
        val access = ai.access()!!
        assertEquals(listOf(GoreeCloudAi, "$SERVER/v1", TOKEN), listOf(access.provider, access.address, access.secret))
        assertTrue(ai.remove(GoreeCloudAi))
        assertNull("Removing the one in use must not start using the other", ai.state.chosen)
        assertNull(ai.access())
        assertEquals(setOf(OpenRouter), reopen(vault).state.saved)
    }

    @Test fun removingTheOtherOneKeepsTheChoice() = with { ai, _ ->
        ai.saveOpenRouter(KEY)
        ai.saveServer(SERVER, TOKEN)
        assertTrue(ai.remove(GoreeCloudAi))
        assertEquals(OpenRouter, ai.state.chosen)
        assertNull(ai.state.serverAddress)
    }

    @Test fun turningAiOffKeepsTheDetailsAndReplacingAKeyDoesNotTurnItOn() = with { ai, vault ->
        ai.saveOpenRouter(KEY)
        assertTrue(ai.choose(null))
        assertTrue(ai.saveOpenRouter("$KEY-2"))
        assertNull(reopen(vault).access())
        assertTrue(ai.choose(OpenRouter))
        assertEquals("$KEY-2", ai.access()!!.secret)
    }

    @Test fun somethingThatIsNotSavedCannotBeChosen() = with { ai, _ ->
        ai.saveOpenRouter(KEY)
        assertFalse(ai.choose(GoreeCloudAi))
        assertEquals(OpenRouter, ai.state.chosen)
    }

    @Test fun removingTheLastOneClearsTheVault() = with { ai, vault ->
        ai.saveOpenRouter(KEY)
        assertTrue(ai.remove(OpenRouter))
        assertNull(vault.saved)
    }

    @Test fun lostDetailsAreAskedForAgain() = with(FakeVault(lost = true)) { ai, _ ->
        assertTrue(ai.state.mustEnterAgain)
        assertNull(ai.access())
        assertEquals(GoreeAiCheck.Refused, ai.checkOpenRouter())
        assertTrue(ai.saveOpenRouter(KEY))
        assertFalse(ai.state.mustEnterAgain)
        assertEquals(KEY, ai.access()!!.secret)
    }

    @Test fun aDeviceProblemChangesNothing() = with { ai, vault ->
        ai.saveOpenRouter(KEY)
        val before = vault.saved!!.copyOf()
        vault.broken = true
        assertFalse(ai.saveServer(SERVER, TOKEN))
        assertFalse(ai.remove(OpenRouter))
        assertNull(ai.access())
        assertEquals(OpenRouter, ai.state.chosen)
        vault.broken = false
        assertArrayEquals(before, vault.saved)
        assertEquals(KEY, ai.access()!!.secret)
    }

    @Test fun damagedDetailsNeverPickAServerOrKey() {
        fun lost(bytes: ByteArray) = try { AiConnections.from(bytes); false } catch (_: AiVaultLost) { true }
        val good = AiConnections(GoreeCloudAi, KEY, SERVER, TOKEN).toBytes()
        assertFalse(lost(good))
        assertTrue(lost(ByteArray(0)))
        assertTrue(lost(good.copyOf(good.size - 1)))
        assertTrue(lost(good + 0))
        assertTrue(lost(good.copyOf().also { it[0] = 2 }))
        assertTrue(lost(AiConnections(OpenRouter, null, SERVER, TOKEN).toBytes()))
        assertTrue(lost(AiConnections(null, KEY, SERVER, null).toBytes()))
        assertTrue(lost(AiConnections(GoreeCloudAi, null, "http://ai.example", TOKEN).toBytes()))
    }

    @Test fun keysAreNeverInText() = with { ai, _ ->
        ai.saveOpenRouter(KEY)
        assertFalse(KEY in ai.access().toString())
        assertFalse(KEY in ai.state.toString())
    }

    @Test fun onlyPlainKeysAreAccepted() = with { ai, vault ->
        for (bad in listOf("", "   ", "short", "two words here", "line\nbreak-in-key", "accent-é-in-key", "x".repeat(1025)))
            assertFalse(bad, ai.saveOpenRouter(bad))
        assertNull(vault.saved)
        assertEquals(GoreeAiCheck.Refused, ai.checkOpenRouter("two words here"))
    }

    @Test fun serverAddressesAreEncryptedUnlessOnThisDevice() {
        assertEquals("https://ai.example", aiServerAddress(" HTTPS://AI.Example/ "))
        assertEquals("https://ai.example:8443/home", aiServerAddress("https://ai.example:8443/home/"))
        assertEquals("https://ai.example:8443", aiServerAddress("https://ai.example:8443/v1/"))
        assertEquals("http://localhost:8080", aiServerAddress("http://localhost:8080"))
        assertEquals("http://127.0.0.1:8080", aiServerAddress("http://127.0.0.1:8080"))
        for (bad in listOf(
            "", "ai.example", "http://ai.example", "http://192.168.1.5", "http://localhost.example", "ftp://ai.example",
            "https://", "https://name:secret@ai.example", "https://ai.example?key=1", "https://ai.example#part",
            "https://ai.example:0", "https://ai.example:70000", "https://ai example", "javascript:alert(1)"
        )) assertNull(bad, aiServerAddress(bad))
    }

    @Test fun openRouterAnswersAreReadHonestly() {
        fun data(fields: String) = openRouterCheck(200, "{\"data\":{$fields}}")
        assertEquals(74.5, (data("\"limit_remaining\":74.5") as GoreeAiCheck.Works).dollarsLeft!!, 0.0)
        assertEquals(0.0, (data("\"limit_remaining\":-0.2") as GoreeAiCheck.Works).dollarsLeft!!, 0.0)
        assertNull((data("\"limit_remaining\":null") as GoreeAiCheck.Works).dollarsLeft)
        assertEquals(GoreeAiCheck.ManagesAccount, data("\"limit_remaining\":1,\"is_management_key\":true"))
        assertEquals(GoreeAiCheck.ManagesAccount, data("\"limit_remaining\":1,\"is_provisioning_key\":true"))
        assertEquals(GoreeAiCheck.Refused, openRouterCheck(401, null))
        assertEquals(GoreeAiCheck.Refused, openRouterCheck(403, null))
        for (unclear in listOf(openRouterCheck(302, null), openRouterCheck(429, null), openRouterCheck(500, null),
            openRouterCheck(200, null), openRouterCheck(200, "<html>"), openRouterCheck(200, "{}"), data("\"usage\":1")))
            assertEquals(GoreeAiCheck.TryLater, unclear)
    }

    @Test fun onlyAGoreeCloudAiServerCountsAsOne() {
        val good = """{"data":{"service":"goreecloud-ai","api":1,"label":"Phone","expires_at":null}}"""
        assertNull((serverCheck(200, good) as GoreeAiCheck.Works).dollarsLeft)
        for (other in listOf("<html>", "{}", "[]", """{"data":{"limit_remaining":1}}""", good.replace("1", "2"), good.replace("goreecloud-ai", "other")))
            assertEquals(other, GoreeAiCheck.NotGoreeCloudAi, serverCheck(200, other))
        assertEquals(GoreeAiCheck.NotGoreeCloudAi, serverCheck(200, null))
        for (status in listOf(301, 302, 404)) assertEquals(GoreeAiCheck.NotGoreeCloudAi, serverCheck(status, null))
        for (status in listOf(401, 403)) assertEquals(GoreeAiCheck.Refused, serverCheck(status, null))
        for (status in listOf(429, 500, 502, 503)) assertEquals(GoreeAiCheck.TryLater, serverCheck(status, null))
    }

    /** One real request to a stand-in server on this computer. */
    private fun answering(answer: String, test: suspend (GoreeAi, String) -> Unit): String {
        java.net.ServerSocket(0, 1, java.net.InetAddress.getByName("127.0.0.1")).use { server ->
            var request = ""
            val thread = kotlin.concurrent.thread {
                server.accept().use { app ->
                    val lines = app.getInputStream().bufferedReader()
                    request = generateSequence { lines.readLine()?.ifEmpty { null } }.joinToString("\n")
                    app.getOutputStream().write(answer.replace("\n", "\r\n").toByteArray())
                }
            }
            with { ai, _ -> test(ai, "http://127.0.0.1:${server.localPort}") }
            thread.join(5000)
            return request
        }
    }

    @Test fun aServerIsTestedWithItsToken() {
        val body = """{"data":{"service":"goreecloud-ai","api":1}}"""
        val request = answering("HTTP/1.1 200 OK\nContent-Length: ${body.length}\nConnection: close\n\n$body") { ai, address ->
            assertTrue(ai.saveServer("$address/v1/", TOKEN))
            assertTrue(ai.checkServer() is GoreeAiCheck.Works)
        }
        assertTrue(request, request.startsWith("GET /v1/key HTTP/1.1\n"))
        assertTrue("Authorization: Bearer $TOKEN" in request.lines())
    }

    @Test fun aServerThatPointsElsewhereNeverGetsTheTokenThere() {
        answering("HTTP/1.1 302 Found\nLocation: http://127.0.0.1:1/v1/key\nContent-Length: 0\nConnection: close\n\n") { ai, address ->
            assertEquals(GoreeAiCheck.NotGoreeCloudAi, ai.checkServer(address, TOKEN))
        }
    }

    @Test fun aServerThatCannotBeTestedSaysWhy() = with { ai, _ ->
        assertNull("Nothing is saved", ai.checkServer())
        assertNull("Not encrypted", ai.checkServer("http://ai.example", TOKEN))
        assertEquals(GoreeAiCheck.Refused, ai.checkServer(SERVER, "two words here"))
        assertEquals(GoreeAiCheck.NoConnection, ai.checkServer("http://127.0.0.1:1", TOKEN))
    }

    @Test fun onlyDetailsThatCouldWorkMayBeSaved() {
        val text = GoreeAiText()
        fun verdict(check: GoreeAiCheck?) = aiVerdict(check, OpenRouter, text)
        assertTrue(verdict(GoreeAiCheck.Works(null)).let { it.good && it.maySave && it.message == text.keyWorks })
        assertEquals(text.keyWorksEmpty, verdict(GoreeAiCheck.Works(0.0)).message)
        assertTrue("8.40" in verdict(GoreeAiCheck.Works(8.4)).message.replace(',', '.'))
        assertEquals(text.serverWorks, aiVerdict(GoreeAiCheck.Works(null), GoreeCloudAi, text).message)
        for (check in listOf(GoreeAiCheck.NoConnection, GoreeAiCheck.TryLater))
            assertTrue(verdict(check).let { !it.good && it.maySave })
        for (check in listOf(null, GoreeAiCheck.Refused, GoreeAiCheck.ManagesAccount, GoreeAiCheck.NotTrusted, GoreeAiCheck.NotGoreeCloudAi))
            assertTrue(verdict(check).let { !it.good && !it.maySave })
    }

    @Test fun theTextNamesTheKindOfDevice() {
        val text = GoreeAiText(device = "tablet")
        assertFalse(Regex("phone|\\$").containsMatchIn(text.toString()))
        assertEquals("This tablet", text.thisDevice)
    }

    @Test fun aVeryLongAnswerIsNotRead() {
        assertNull(ByteArray(5000).inputStream().readAtMost(4999))
        assertEquals(5000, ByteArray(5000).inputStream().readAtMost(5000)!!.length)
    }

    @Test fun aNewAccountGetsTheSameConnectionsOnlyWhenAsked() = with { ai, vault ->
        ai.saveOpenRouter(KEY)
        ai.saveServer(SERVER, TOKEN)
        ai.choose(GoreeCloudAi)
        val place = FakeVault()
        val other = reopen(place)
        assertTrue(ai.copyTo(other))
        assertEquals(setOf(GoreeCloudAi, OpenRouter), other.state.saved)
        assertEquals(listOf("$SERVER/v1", TOKEN), other.access()!!.let { listOf(it.address, it.secret) })
        assertTrue(other.remove(GoreeCloudAi))
        assertEquals("The first keeps its own", TOKEN, ai.access()!!.secret)
        assertTrue(ai.copyTo(ai))
        assertEquals(TOKEN, reopen(vault).access()!!.secret)
        place.broken = true
        assertFalse(ai.copyTo(other))
        place.broken = false
        vault.lost = true
        assertFalse("Lost details are never copied", ai.copyTo(other))
        assertEquals(setOf(OpenRouter), reopen(place).state.saved)
    }

    @Test fun aNameOfAnAccountNeverLeavesItsFolderOrMeetsAnother() {
        assertEquals("goree_ai.0123456789abcdef", aiVaultName("0123456789abcdef"))
        for (bad in listOf("", "../x", "a/b", "a.b", "A", "a b", "é", "a".repeat(65)))
            assertTrue(bad, runCatching { aiVaultName(bad) }.exceptionOrNull() is IllegalArgumentException)
    }
}
