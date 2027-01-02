package com.goreecloud.ui.material3

import android.app.Application
import android.content.Context
import android.graphics.Bitmap
import android.view.WindowManager
import androidx.activity.ComponentActivity
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.asAndroidBitmap
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.semantics.SemanticsProperties
import androidx.compose.ui.semantics.getOrNull
import androidx.compose.ui.test.assertIsEnabled
import androidx.compose.ui.test.assertIsNotEnabled
import androidx.compose.ui.test.assertTextContains
import androidx.compose.ui.test.captureToImage
import androidx.compose.ui.test.hasClickAction
import androidx.compose.ui.test.hasContentDescription
import androidx.compose.ui.test.hasSetTextAction
import androidx.compose.ui.test.hasText
import androidx.compose.ui.test.junit4.StateRestorationTester
import androidx.compose.ui.test.junit4.createAndroidComposeRule
import androidx.compose.ui.test.onNodeWithContentDescription
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.onRoot
import androidx.compose.ui.test.performClick
import androidx.compose.ui.test.performScrollTo
import androidx.compose.ui.test.performTextInput
import androidx.compose.ui.unit.Density
import androidx.compose.ui.unit.LayoutDirection
import androidx.test.ext.junit.runners.AndroidJUnit4
import androidx.test.platform.app.InstrumentationRegistry
import com.goreecloud.ui.material3.GoreeAiProvider.GoreeCloudAi
import com.goreecloud.ui.material3.GoreeAiProvider.OpenRouter
import java.io.File
import kotlinx.coroutines.runBlocking
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNotEquals
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith

private const val KEY = "sk-or-v1-made-up-key"
private const val TOKEN = "made-up-server-token"
private const val SERVER = "https://ai.example.com"

/** The real page on a real Android, with a made-up app. Nothing here uses the network, and every key is made up. */
@RunWith(AndroidJUnit4::class)
class GoreeIntegrationsTest {
    @get:Rule val rule = createAndroidComposeRule<ComponentActivity>()

    private class Memory(var saved: ByteArray? = null) : AiVault {
        override fun read(): ByteArray? = saved?.copyOf()
        override fun write(plain: ByteArray) { saved = plain.copyOf() }
        override fun clear() { saved = null }
    }

    private val asked = mutableListOf<Pair<String, String>>()
    private var answer: GoreeAiCheck = GoreeAiCheck.Works(null)
    private var identityAsked = 0
    private var signedOut = 0
    private var left = 0
    private val context: Context = InstrumentationRegistry.getInstrumentation().targetContext

    private fun ai(key: String? = null, server: Boolean = false, use: GoreeAiProvider? = null) = runBlocking {
        GoreeAi(Memory(), ask = { address, secret, _ -> asked += address to secret; answer }).also {
            it.load()
            if (server) it.saveServer(SERVER, TOKEN)
            if (key != null) it.saveOpenRouter(key)
            if (server || key != null) it.choose(use)
        }
    }

    private fun screenshots(open: Boolean = true) = GoreeScreenshots.install(
        context.applicationContext as Application, startsBlocked = false,
        context.getSharedPreferences("goree_integrations_test", Context.MODE_PRIVATE).also { it.edit().clear().commit() }
    ).also { if (open) it.chooseForSecrets(GoreeScreenshotMode.Always) }

    private fun list(ai: GoreeAi) = listOf(
        GoreeIntegration(
            "server", "Notify server", mandatory = true, GoreeIntegrationState.Connected, "Connected to notify.example.com",
            "Mandatory. Your alerts come from here.", IntegrationIcons.window, place = "notify.example.com"
        ),
        GoreeIntegration(
            "identity", "GoreeCloud Identity", mandatory = true, GoreeIntegrationState.Connected, "Signed in as alex",
            "Mandatory. Notify needs it to know whose alerts to show, so it cannot be switched off.", IntegrationIcons.key,
            place = "identity.example.com",
            facts = listOf(
                GoreeIntegrationFact("State", "Connected, signed in as alex"), GoreeIntegrationFact("Last worked", "Today, 7:02 AM"),
                GoreeIntegrationFact("What Notify gets", "Your name, and a key that is renewed every few minutes"),
                GoreeIntegrationFact("What Notify never sees", "Your password or passkey")
            ),
            test = { identityAsked++; GoreeIntegrationCheck(true, "It works", "Identity answers.") },
            action = GoreeIntegrationAction("Sign out") { signedOut++ }
        ),
        goreeUiIntegration()
    ) + goreeAiIntegrations(ai)

    private fun show(
        ai: GoreeAi, dark: Boolean = false, fontScale: Float = 1f, direction: LayoutDirection = LayoutDirection.Ltr,
        screenshots: GoreeScreenshots = screenshots()
    ) = rule.setContent {
        CompositionLocalProvider(
            LocalDensity provides Density(LocalDensity.current.density, fontScale), LocalLayoutDirection provides direction
        ) {
            GoreeCloudExpressiveTheme(customAccent = Color(0xFF5F41AE), darkTheme = dark) {
                GoreeIntegrations(list(ai), "Notify", screenshots, { left++ })
            }
        }
    }

    private fun button(label: String) = rule.onNode(hasText(label) and hasClickAction())
    private fun tap(label: String) = button(label).performScrollTo().performClick()
    private fun input(label: String) = rule.onNode(hasContentDescription(label) and hasSetTextAction())
    private fun type(label: String, value: String) = input(label).performScrollTo().performTextInput(value)

    /** Kept with the test results, to compare with the approved drawing. */
    private fun picture(name: String) {
        rule.waitForIdle()
        val folder = InstrumentationRegistry.getArguments().getString("additionalTestOutputDir") ?: return
        File(folder).mkdirs()
        File(folder, "integrations-$name.png").outputStream().use {
            rule.onRoot().captureToImage().asAndroidBitmap().compress(Bitmap.CompressFormat.PNG, 100, it)
        }
    }

    // The approved screens.

    @Test fun theListShowsWhatWorksAndContactsNobody() {
        show(ai())
        for (words in listOf("Everything Notify works with today.", "Mandatory", "Optional", "Off. Needs an address and a token", "Off. Needs an API key"))
            rule.onNodeWithText(words).assertExists()
        picture("1-list")
        assertTrue("Opening the page must not contact anyone", asked.isEmpty() && identityAsked == 0)
    }

    @Test fun aMandatoryOneCannotBeDisconnected() {
        show(ai())
        tap("GoreeCloud Identity")
        rule.onNodeWithText("so it cannot be switched off", substring = true).assertExists()
        rule.onNodeWithContentDescription("This phone is connected to GoreeCloud Identity").assertExists()
        button("Disconnect").assertDoesNotExist()
        picture("2-mandatory")
        assertEquals("Opening a page must not contact anyone", 0, identityAsked)
        tap("Test connection")
        rule.onNodeWithText("Identity answers.").assertExists()
        assertEquals(1, identityAsked)
        tap("Sign out")
        assertEquals(1, signedOut)
    }

    @Test fun anOptionalOneIsConnected() {
        val ai = ai()
        show(ai)
        tap("GoreeCloud AI server")
        button("Test and connect").assertIsNotEnabled()
        picture("3-connect")
        type("Server address", SERVER)
        type("Access token", TOKEN)
        assertTrue("Typing must not contact anyone", asked.isEmpty())
        tap("Test and connect")
        rule.waitUntil(5000) { ai.state.chosen == GoreeCloudAi }
        assertEquals(listOf("$SERVER/v1" to TOKEN), asked)
        rule.onNodeWithText("In use").assertExists()
        picture("4-connected-list")
    }

    @Test fun aRefusedTokenIsShownWhereItMatters() {
        show(ai(server = true, use = GoreeCloudAi))
        answer = GoreeAiCheck.Refused
        tap("GoreeCloud AI server")
        tap("Test connection")
        rule.onNodeWithText("Token refused").assertExists()
        rule.onNodeWithContentDescription("The connection from this phone to GoreeCloud AI server does not work").assertExists()
        rule.onNodeWithText("Saved and hidden").assertExists()
        rule.onNodeWithText(TOKEN, substring = true).assertDoesNotExist()
        button("Enter new details").assertIsEnabled()
        picture("5-refused")
        rule.onNodeWithContentDescription("Back").performClick()
        rule.onNodeWithText("Needs attention. Token refused").assertExists()
        answer = GoreeAiCheck.Works(null)
        tap("GoreeCloud AI server")
        tap("Test again")
        rule.onNodeWithText("Connected to your server.").assertExists()
    }

    @Test fun disconnectingAsksFirstAndNeverSwitches() {
        val ai = ai(key = KEY, server = true, use = GoreeCloudAi)
        show(ai)
        tap("GoreeCloud AI server")
        tap("Disconnect")
        rule.onNodeWithText("Disconnect GoreeCloud AI server?").assertExists()
        rule.onNodeWithText("Keep it").performClick()
        rule.waitForIdle()
        assertEquals(setOf(GoreeCloudAi, OpenRouter), ai.state.saved)
        tap("Disconnect")
        rule.waitForIdle()
        rule.onAllNodes(hasText("Disconnect") and hasClickAction()).run { get(fetchSemanticsNodes().lastIndex) }.performClick()
        rule.waitUntil(5000) { GoreeCloudAi !in ai.state.saved }
        assertNull("Disconnecting one must not start using the other", ai.state.chosen)
        rule.onNodeWithText("Saved, not in use").assertExists()
        assertTrue(asked.isEmpty())
    }

    @Test fun inTheDarkWithOneThatNeedsAttention() {
        answer = GoreeAiCheck.Refused
        show(ai(server = true, use = GoreeCloudAi), dark = true)
        tap("GoreeCloud AI server")
        tap("Test connection")
        rule.onNodeWithContentDescription("Back").performClick()
        rule.onNodeWithText("Needs attention. Token refused").assertExists()
        picture("6-dark")
    }

    // What follows from them.

    @Test fun wrongDetailsAreNotSaved() {
        answer = GoreeAiCheck.Refused
        val ai = ai()
        show(ai)
        tap("OpenRouter")
        type("OpenRouter API key", KEY)
        tap("Test and connect")
        rule.onNodeWithText("OpenRouter refused this key", substring = true).assertExists()
        button("Save without a test").assertDoesNotExist()
        picture("7-key-refused")
        assertTrue(ai.state.saved.isEmpty())
        type("OpenRouter API key", "x")
        button("Test and connect").assertIsEnabled()
    }

    @Test fun anAddressWithoutEncryptionIsNeverContacted() {
        val ai = ai()
        show(ai)
        tap("GoreeCloud AI server")
        type("Server address", "http://ai.example.com")
        type("Access token", TOKEN)
        tap("Test and connect")
        rule.onNodeWithText("This address cannot be used", substring = true).assertExists()
        assertTrue(asked.isEmpty() && ai.state.saved.isEmpty())
    }

    @Test fun withoutAConnectionThePersonMaySaveAnyway() {
        answer = GoreeAiCheck.NoConnection
        val ai = ai()
        show(ai)
        tap("OpenRouter")
        type("OpenRouter API key", KEY)
        tap("Test and connect")
        assertTrue("A failed test must not save by itself", ai.state.saved.isEmpty())
        tap("Save without a test")
        rule.waitUntil(5000) { ai.state.chosen == OpenRouter }
    }

    @Test fun aSavedOneIsUsedOnlyWhenThePersonSaysSo() {
        val ai = ai(key = KEY)
        show(ai)
        rule.onNodeWithText("Saved, not in use").assertExists()
        tap("OpenRouter")
        assertNull(ai.state.chosen)
        tap("Use it")
        rule.waitUntil(5000) { ai.state.chosen == OpenRouter }
        rule.onNodeWithContentDescription("This phone is connected to OpenRouter").assertExists()
    }

    @Test fun theBackGestureGoesOnePageAtATime() {
        show(ai(server = true, use = GoreeCloudAi))
        tap("GoreeCloud AI server")
        tap("Enter new details")
        input("Server address").assertTextContains(SERVER)
        fun back() { rule.waitForIdle(); rule.runOnUiThread { rule.activity.onBackPressedDispatcher.onBackPressed() }; rule.waitForIdle() }
        back()
        rule.onNodeWithText("Saved and hidden").assertExists()
        back()
        rule.onNodeWithText("Everything Notify works with today.").assertExists()
        assertEquals(0, left)
        rule.onNodeWithContentDescription("Back").performClick()
        assertEquals(1, left)
    }

    @Test fun enteringATokenIsProtectedFromScreenshots() {
        // An app installs the protection before its first screen, so start the screen again after it.
        val screenshots = screenshots(open = false)
        rule.activityRule.scenario.recreate()
        show(ai(), screenshots = screenshots)
        fun secure() = rule.runOnUiThread<Int> { rule.activity.window.attributes.flags and WindowManager.LayoutParams.FLAG_SECURE }
        assertEquals(0, secure())
        tap("GoreeCloud AI server")
        rule.waitForIdle()
        assertNotEquals(0, secure())
        rule.onNodeWithContentDescription("Back").performClick()
        rule.waitForIdle()
        assertEquals(0, secure())
    }

    @Test fun aTypedTokenIsHiddenAndNotWrittenToTheSavedScreen() {
        val restoring = StateRestorationTester(rule)
        val ai = ai()
        val screenshots = screenshots()
        restoring.setContent { GoreeCloudExpressiveTheme { GoreeIntegrations(list(ai), "Notify", screenshots, {}) } }
        tap("GoreeCloud AI server")
        type("Server address", SERVER)
        type("Access token", TOKEN)
        fun seen() = input("Access token").fetchSemanticsNode().config.getOrNull(SemanticsProperties.EditableText)?.text
        assertNotEquals(TOKEN, seen())
        rule.onNodeWithContentDescription("Show Access token").performClick()
        rule.waitForIdle()
        assertEquals(TOKEN, seen())
        restoring.emulateSavedInstanceStateRestore()
        input("Server address").assertTextContains(SERVER)
        button("Test and connect").assertIsNotEnabled()
    }

    @Test fun everythingIsReachableWithVeryLargeText() {
        show(ai(), fontScale = 2f)
        rule.onNodeWithText("Optional ones send nothing", substring = true).performScrollTo()
        picture("8-large-text")
        tap("GoreeCloud AI server")
        button("Test and connect").performScrollTo()
        picture("9-large-text-connect")
    }

    @Test fun rightToLeft() {
        show(ai(), direction = LayoutDirection.Rtl)
        picture("10-right-to-left")
        tap("GoreeCloud Identity")
        picture("11-right-to-left-page")
    }

    @Test fun everythingToTapIsLargeEnough() {
        show(ai(server = true, use = GoreeCloudAi))
        fun check() {
            val count = rule.onAllNodes(hasClickAction()).fetchSemanticsNodes().size
            assertTrue(count > 0)
            for (index in 0 until count) {
                val node = rule.onAllNodes(hasClickAction())[index].performScrollTo().fetchSemanticsNode()
                val area = node.touchBoundsInRoot
                val least = rule.density.density * 48 - 1f
                assertTrue("${area.size}: ${node.config}", area.height >= least && area.width >= least)
            }
        }
        check()
        tap("GoreeCloud AI server")
        check()
        tap("Enter new details")
        check()
    }
}
