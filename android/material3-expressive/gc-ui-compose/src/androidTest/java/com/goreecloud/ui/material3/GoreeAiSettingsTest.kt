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
import androidx.compose.ui.test.assertIsEnabled
import androidx.compose.ui.test.assertIsNotEnabled
import androidx.compose.ui.test.assertIsSelected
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
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNotEquals
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith

private const val KEY = "sk-or-v1-made-up-key"
private const val TOKEN = "made-up-server-token"
private const val SERVER = "https://ai.example.com"

/** The real screen on a real Android. Nothing here uses the network, and every key is made up. */
@RunWith(AndroidJUnit4::class)
class GoreeAiSettingsTest {
    @get:Rule val rule = createAndroidComposeRule<ComponentActivity>()

    private class Memory(var saved: ByteArray? = null, var lost: Boolean = false) : AiVault {
        override fun read(): ByteArray? = if (lost) throw AiVaultLost() else saved?.copyOf()
        override fun write(plain: ByteArray) { saved = plain.copyOf(); lost = false }
        override fun clear() { saved = null; lost = false }
    }

    private val asked = mutableListOf<Pair<String, String>>()
    private var answer: GoreeAiCheck = GoreeAiCheck.Works(8.4)
    private val context: Context = InstrumentationRegistry.getInstrumentation().targetContext
    private var left = 0

    private fun ai(vault: Memory = Memory(), key: String? = null, server: Boolean = false, use: GoreeAiProvider? = OpenRouter) = runBlocking {
        GoreeAi(vault, ask = { address, secret, _ -> asked += address to secret; answer }).also {
            it.load()
            if (server) it.saveServer(SERVER, TOKEN)
            if (key != null) it.saveOpenRouter(key)
            if (server || key != null) it.choose(use)
        }
    }

    private fun screenshots(open: Boolean = true) = GoreeScreenshots.install(
        context.applicationContext as Application, startsBlocked = false,
        context.getSharedPreferences("goree_ai_settings_test", Context.MODE_PRIVATE).also { it.edit().clear().commit() }
    ).also { if (open) it.chooseForSecrets(GoreeScreenshotMode.Always) }

    private fun show(
        ai: GoreeAi, dark: Boolean = false, fontScale: Float = 1f, direction: LayoutDirection = LayoutDirection.Ltr,
        hasAiFeature: Boolean = true, screenshots: GoreeScreenshots = screenshots()
    ) = rule.setContent {
        CompositionLocalProvider(
            LocalDensity provides Density(LocalDensity.current.density, fontScale), LocalLayoutDirection provides direction
        ) {
            GoreeCloudExpressiveTheme(customAccent = Color(0xFF2B55C7), darkTheme = dark) {
                GoreeAiSettings(ai, screenshots, { left++ }, hasAiFeature = hasAiFeature)
            }
        }
    }

    private fun tap(label: String) = rule.onNode(hasText(label) and hasClickAction()).performScrollTo().performClick()
    private fun type(label: String, value: String) =
        rule.onNode(hasContentDescription(label) and hasSetTextAction()).performScrollTo().performTextInput(value)
    private fun button(label: String) = rule.onNode(hasText(label) and hasClickAction())

    /** Kept with the test results, to compare with the approved drawing. */
    private fun picture(name: String) {
        rule.waitForIdle()
        val folder = InstrumentationRegistry.getArguments().getString("additionalTestOutputDir") ?: return
        File(folder).mkdirs()
        File(folder, "ai-settings-$name.png").outputStream().use {
            rule.onRoot().captureToImage().asAndroidBitmap().compress(Bitmap.CompressFormat.PNG, 100, it)
        }
    }

    // The six approved states.

    @Test fun offWithNothingConnected() {
        show(ai())
        rule.onNodeWithText("AI is off").assertExists()
        rule.onNodeWithContentDescription("Your questions go nowhere").assertExists()
        button("GoreeCloud AI server").assertExists()
        picture("1-off")
        assertTrue("Opening the page must not contact anyone", asked.isEmpty())
    }

    @Test fun aKeyThatWorksIsSavedAndUsed() {
        val ai = ai()
        show(ai)
        tap("OpenRouter")
        button("Test connection").assertIsNotEnabled()
        type("OpenRouter API key", KEY)
        assertTrue("Typing must not contact anyone", asked.isEmpty())
        tap("Test connection")
        rule.onNodeWithText("$8.40", substring = true).assertExists()
        assertEquals(listOf(GoreeAi.OPENROUTER_ADDRESS to KEY), asked)
        assertNull("Testing must not save", ai.state.chosen)
        picture("2-key-works")
        tap("Save and use OpenRouter")
        rule.waitUntil(5000) { ai.state.chosen == OpenRouter }
        rule.onNodeWithText("AI is on").assertExists()
        assertEquals(KEY, runBlocking { ai.access() }!!.secret)
    }

    @Test fun aRefusedKeyCannotBeSaved() {
        answer = GoreeAiCheck.Refused
        val ai = ai()
        show(ai)
        tap("OpenRouter")
        type("OpenRouter API key", KEY)
        tap("Test connection")
        button("Save and use OpenRouter").assertIsNotEnabled()
        button("Test again").assertIsEnabled()
        picture("3-key-refused")
        type("OpenRouter API key", "x")
        button("Test connection").assertIsEnabled()
        assertTrue(ai.state.saved.isEmpty())
    }

    @Test fun inUse() {
        show(ai(key = KEY, server = true))
        button("OpenRouter").assertIsSelected()
        rule.onNodeWithText("ai.example.com").assertExists()
        rule.onNodeWithText(KEY, substring = true).assertDoesNotExist()
        rule.onNodeWithContentDescription("Your questions go from this phone to OpenRouter").assertExists()
        picture("4-in-use")
    }

    @Test fun inUseInTheDark() {
        show(ai(key = KEY, server = true), dark = true)
        rule.onNodeWithText("AI is on").assertExists()
        picture("5-in-use-dark")
    }

    @Test fun lostDetailsAreAskedForAgain() {
        val ai = ai(Memory(lost = true))
        show(ai)
        rule.onNodeWithText("Enter your key again").assertExists()
        picture("6-enter-again")
    }

    // What follows from them.

    @Test fun aServerIsConnected() {
        answer = GoreeAiCheck.Works(null)
        val ai = ai()
        show(ai)
        tap("GoreeCloud AI server")
        type("Server address", SERVER)
        type("Access token", TOKEN)
        tap("Test connection")
        rule.onNodeWithText("Connected to your server.").assertExists()
        assertEquals(listOf("$SERVER/v1" to TOKEN), asked)
        picture("7-server-works")
        tap("Save and use server")
        rule.waitUntil(5000) { ai.state.chosen == GoreeCloudAi }
        rule.onNodeWithContentDescription("Your questions go from this phone to your server").assertExists()
        picture("8-server-in-use")
    }

    @Test fun anAddressWithoutEncryptionIsNeverContacted() {
        show(ai())
        tap("GoreeCloud AI server")
        type("Server address", "http://ai.example.com")
        type("Access token", TOKEN)
        tap("Test connection")
        rule.onNodeWithText("This address cannot be used", substring = true).assertExists()
        button("Save and use server").assertIsNotEnabled()
        assertTrue(asked.isEmpty())
    }

    @Test fun withoutAConnectionTheDetailsCanStillBeSaved() {
        answer = GoreeAiCheck.NoConnection
        val ai = ai()
        show(ai)
        tap("OpenRouter")
        type("OpenRouter API key", KEY)
        tap("Test connection")
        tap("Save and use OpenRouter")
        rule.waitUntil(5000) { ai.state.chosen == OpenRouter }
    }

    @Test fun thePersonSwitchesAndTurnsOff() {
        val ai = ai(key = KEY, server = true)
        show(ai)
        tap("GoreeCloud AI server")
        rule.waitUntil(5000) { ai.state.chosen == GoreeCloudAi }
        tap("Off")
        rule.waitUntil(5000) { ai.state.chosen == null }
        assertNull(runBlocking { ai.access() })
        assertEquals(setOf(GoreeCloudAi, OpenRouter), ai.state.saved)
        rule.onNodeWithText("AI is off").assertExists()
        picture("9-off-but-saved")
    }

    @Test fun aSavedKeyIsTestedWithoutShowingItAndRemovedOnlyAfterAsking() {
        val ai = ai(key = KEY, server = true)
        show(ai)
        rule.onNodeWithContentDescription("Change OpenRouter key").performScrollTo().performClick()
        rule.onNode(hasContentDescription("OpenRouter API key") and hasSetTextAction()).assertTextContains("")
        tap("Test saved details")
        rule.onNodeWithText("$8.40", substring = true).assertExists()
        assertEquals(KEY, asked.single().second)
        picture("10-change-key")
        tap("Remove from this phone")
        rule.onNodeWithText("Cancel").performClick()
        assertTrue(OpenRouter in ai.state.saved)
        tap("Remove from this phone")
        rule.onNode(hasText("Remove") and hasClickAction()).performClick()
        rule.waitUntil(5000) { OpenRouter !in ai.state.saved }
        assertNull("Removing one must not start using the other", ai.state.chosen)
        rule.onNodeWithText("Not connected").assertExists()
    }

    @Test fun backLeavesTheEntryFirstAndThenThePage() {
        show(ai())
        tap("OpenRouter")
        rule.onNodeWithText("Paste a key", substring = true).assertExists()
        rule.waitForIdle()
        rule.runOnUiThread { rule.activity.onBackPressedDispatcher.onBackPressed() }
        rule.onNodeWithText("AI is off").assertExists()
        assertEquals(0, left)
        rule.onNodeWithContentDescription("Back").performClick()
        assertEquals(1, left)
    }

    @Test fun enteringAKeyIsProtectedFromScreenshots() {
        // An app installs the protection before its first screen, so start the screen again after it.
        val screenshots = screenshots(open = false)
        rule.activityRule.scenario.recreate()
        show(ai(), screenshots = screenshots)
        fun secure() = rule.runOnUiThread<Int> { rule.activity.window.attributes.flags and WindowManager.LayoutParams.FLAG_SECURE }
        assertEquals(0, secure())
        tap("OpenRouter")
        rule.waitForIdle()
        assertNotEquals(0, secure())
        rule.onNodeWithContentDescription("Back").performClick()
        rule.waitForIdle()
        assertEquals(0, secure())
    }

    @Test fun aTypedKeyIsNotWrittenToTheSavedScreen() {
        val restoring = StateRestorationTester(rule)
        val ai = ai()
        val screenshots = screenshots()
        restoring.setContent { GoreeCloudExpressiveTheme { GoreeAiSettings(ai, screenshots, {}) } }
        tap("GoreeCloud AI server")
        type("Server address", SERVER)
        type("Access token", TOKEN)
        restoring.emulateSavedInstanceStateRestore()
        rule.onNode(hasContentDescription("Server address") and hasSetTextAction()).assertTextContains(SERVER)
        button("Test connection").assertIsNotEnabled()
    }

    @Test fun anAppWithoutAnAiFeatureSaysSo() {
        show(ai(), hasAiFeature = false)
        rule.onNodeWithText("This app has no AI features yet", substring = true).assertExists()
    }

    @Test fun everythingIsReachableWithVeryLargeText() {
        answer = GoreeAiCheck.Refused
        show(ai(key = KEY, server = true), fontScale = 2f)
        rule.onNodeWithText("Keys are encrypted", substring = true).performScrollTo()
        picture("11-large-text")
        rule.onNodeWithContentDescription("Change server").performScrollTo().performClick()
        tap("Test saved details")
        button("Remove from this phone").performScrollTo()
        picture("12-large-text-refused")
    }

    @Test fun rightToLeft() {
        show(ai(key = KEY), direction = LayoutDirection.Rtl)
        button("OpenRouter").assertIsSelected()
        picture("13-right-to-left")
    }

    @Test fun everythingToTapIsLargeEnough() {
        val ai = ai(key = KEY, server = true)
        show(ai)
        fun check() {
            val nodes = rule.onAllNodes(hasClickAction()).fetchSemanticsNodes()
            assertFalse(nodes.isEmpty())
            for (node in nodes) {
                // What is scrolled out of view has no touch area yet, so its own size counts there.
                val height = maxOf(node.touchBoundsInRoot.height, node.size.height.toFloat())
                val width = maxOf(node.touchBoundsInRoot.width, node.size.width.toFloat())
                assertTrue("$width x $height: ${node.config}", height >= 48.dpToPx() && width >= 48.dpToPx())
            }
        }
        check()
        rule.onNodeWithContentDescription("Change server").performScrollTo().performClick()
        check()
    }

    private fun Int.dpToPx() = rule.density.density * this - 1f
}
