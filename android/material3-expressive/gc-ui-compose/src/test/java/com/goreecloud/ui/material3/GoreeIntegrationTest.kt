package com.goreecloud.ui.material3

import com.goreecloud.ui.material3.GoreeIntegrationState.Attention
import com.goreecloud.ui.material3.GoreeIntegrationState.Connected
import com.goreecloud.ui.material3.GoreeIntegrationState.Off
import com.goreecloud.ui.material3.GoreeIntegrationState.Saved
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.runBlocking
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertThrows
import org.junit.Assert.assertTrue
import org.junit.Test

class GoreeIntegrationTest {
    private class Memory(var saved: ByteArray? = null) : AiVault {
        override fun read(): ByteArray? = saved
        override fun write(plain: ByteArray) { saved = plain }
        override fun clear() { saved = null }
    }

    private val asked = mutableListOf<String>()
    private var answer: GoreeAiCheck = GoreeAiCheck.Works(null)
    private val ai = GoreeAi(Memory(), Dispatchers.Unconfined) { address, _, _ -> asked += address; answer }
    private fun server() = goreeAiIntegrations(ai).first()
    private fun openRouter() = goreeAiIntegrations(ai).last()
    private val typed = mapOf("address" to "https://ai.example.com", "secret" to "made-up-token")

    private fun one(state: GoreeIntegrationState, mandatory: Boolean = false, connection: GoreeIntegrationConnection? = null) =
        GoreeIntegration("one", "One", mandatory, state, "Fine", "About", IntegrationIcons.key, connection = connection)

    @Test fun `a failed test turns connected into needs attention and nothing else`() {
        val failed = GoreeIntegrationCheck(false, "Refused", "No")
        assertEquals(Attention, one(Connected).shown(failed))
        assertEquals(Connected, one(Connected).shown(GoreeIntegrationCheck(true, "Works", "Yes")))
        assertEquals(Connected, one(Connected).shown(null))
        for (state in listOf(Attention, Saved, Off)) assertEquals(state, one(state).shown(failed))
    }

    @Test fun `only an optional one that is set up can be disconnected`() {
        val connection = server().connection
        assertTrue(one(Connected, connection = connection).canDisconnect)
        assertTrue(one(Saved, connection = connection).canDisconnect)
        assertFalse(one(Off, connection = connection).canDisconnect)
        assertFalse(one(Connected, mandatory = true, connection = connection).canDisconnect)
        assertFalse(one(Connected).canDisconnect)
    }

    @Test fun `a saved secret can never be handed to the screen`() {
        assertThrows(IllegalArgumentException::class.java) { GoreeIntegrationField("key", "Key", secret = true, saved = "made-up") }
    }

    @Test fun `both AI connections start off and ask nobody`() = runBlocking {
        ai.load()
        assertEquals(listOf(Off, Off), goreeAiIntegrations(ai).map { it.state })
        assertTrue(goreeAiIntegrations(ai).none { it.mandatory })
        assertEquals(listOf("address", "secret"), server().connection!!.fields.map { it.id })
        assertEquals(listOf("secret"), openRouter().connection!!.fields.map { it.id })
        assertTrue(asked.isEmpty())
    }

    @Test fun `connecting one saves it, uses it and shows no secret`() = runBlocking {
        assertTrue(server().connection!!.test(typed).good)
        assertEquals("A test must not save", Off, server().state)
        assertTrue(server().connection!!.save(typed))
        assertEquals(Connected, server().state)
        assertEquals("ai.example.com", server().place)
        val words = server().facts.flatMap { listOf(it.label, it.value) } + server().status + server().connection!!.fields.map { it.saved }
        assertTrue(words.none { "made-up-token" in it })
    }

    @Test fun `removing the one in use never switches to the other`() = runBlocking {
        server().connection!!.save(typed)
        openRouter().connection!!.save(mapOf("secret" to "made-up-key"))
        assertEquals(listOf(Saved, Connected), goreeAiIntegrations(ai).map { it.state })
        assertTrue(openRouter().connection!!.remove())
        assertEquals(listOf(Saved, Off), goreeAiIntegrations(ai).map { it.state })
        assertNull(ai.state.chosen)
        assertTrue(server().use!!())
        assertEquals(Connected, server().state)
    }

    @Test fun `what a test found is said in short and decides about saving`() = runBlocking {
        suspend fun check(found: GoreeAiCheck) = run { answer = found; server().connection!!.test(typed) }
        assertEquals("Token refused", check(GoreeAiCheck.Refused).title)
        assertFalse(check(GoreeAiCheck.Refused).maySave)
        assertFalse(check(GoreeAiCheck.NotTrusted).maySave)
        assertTrue(check(GoreeAiCheck.NoConnection).maySave)
        assertFalse(check(GoreeAiCheck.NoConnection).good)
        asked.clear()
        val open = server().connection!!.test(typed + ("address" to "http://ai.example.com"))
        assertEquals("Wrong address", open.title)
        assertTrue("An address without encryption is never contacted", asked.isEmpty())
    }

    @Test fun `GoreeCloud UI is mandatory, built in and has nothing to test or end`() {
        val ui = goreeUiIntegration()
        assertTrue(ui.mandatory && ui.state == Connected)
        assertNull(ui.tests)
        assertFalse(ui.canDisconnect)
    }
}
