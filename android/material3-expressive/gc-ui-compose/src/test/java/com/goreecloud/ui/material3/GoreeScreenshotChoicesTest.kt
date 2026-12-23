package com.goreecloud.ui.material3

import com.goreecloud.ui.material3.GoreeScreenshotMode.Always
import com.goreecloud.ui.material3.GoreeScreenshotMode.Block
import com.goreecloud.ui.material3.GoreeScreenshotMode.UntilLeaving
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test

class GoreeScreenshotChoicesTest {
    private fun choices(app: GoreeScreenshotMode, secrets: GoreeScreenshotMode = Block, hide: Boolean = false) =
        GoreeScreenshotChoices(app, secrets, hide)

    @Test fun aSensitiveAppStartsBlockedAndHidden() {
        val start = GoreeScreenshotChoices.restore(emptyMap<String, Any>(), startsBlocked = true)
        assertEquals(listOf(Block, Block, true), listOf(start.app, start.secrets, start.hideFromRecents))
        assertTrue(start.blocks(secretOnScreen = false))
    }

    @Test fun anOrdinaryAppStartsOpenExceptForSecrets() {
        val start = GoreeScreenshotChoices.restore(emptyMap<String, Any>(), startsBlocked = false)
        assertEquals(listOf(Always, Block, false), listOf(start.app, start.secrets, start.hideFromRecents))
        assertFalse(start.blocks(secretOnScreen = false))
        assertTrue(start.blocks(secretOnScreen = true))
    }

    @Test fun aSavedChoiceReplacesTheStartingPoint() {
        val saved = mapOf("app" to "Always", "secrets" to "Always", "hide_from_recents" to false)
        val restored = GoreeScreenshotChoices.restore(saved, startsBlocked = true)
        assertEquals(listOf(Always, Always, false), listOf(restored.app, restored.secrets, restored.hideFromRecents))
        assertTrue(GoreeScreenshotChoices.restore(mapOf("app" to "Block"), startsBlocked = false).blocks(false))
    }

    @Test fun damagedOrTemporaryValuesCountAsBlockedAndHidden() {
        for (value in listOf("UntilLeaving", "always", "", 7, true, null)) {
            val restored = GoreeScreenshotChoices.restore(
                mapOf("app" to value, "secrets" to value, "hide_from_recents" to "no"), startsBlocked = false
            )
            assertEquals(
                "$value", listOf(Block, Block, true),
                listOf(restored.app, restored.secrets, restored.hideFromRecents)
            )
        }
    }

    @Test fun secretsAreNeverMoreOpenThanTheApp() {
        for (app in GoreeScreenshotMode.entries) for (secrets in GoreeScreenshotMode.entries) {
            val result = choices(app, secrets)
            assertEquals(minOf(app, secrets), result.secrets)
            if (result.blocks(secretOnScreen = false)) assertTrue(result.blocks(secretOnScreen = true))
            if (result.showsInRecents(secretOnScreen = true)) assertTrue(result.showsInRecents(secretOnScreen = false))
        }
        // Blocking the app also closes its secrets, so allowing it again later does not reopen them.
        assertEquals(Block, choices(Always, Always).with(app = Block).with(app = Always).secrets)
    }

    @Test fun aTemporaryChoiceEndsWhenLeaving() {
        val left = choices(UntilLeaving, UntilLeaving).afterLeaving()!!
        assertEquals(listOf(Block, Block), listOf(left.app, left.secrets))
        val kept = choices(Always, UntilLeaving).afterLeaving()!!
        assertEquals(listOf(Always, Block), listOf(kept.app, kept.secrets))
    }

    @Test fun leavingSavesNothingWhenNoTemporaryChoiceIsInForce() {
        for (app in listOf(Block, Always)) for (secrets in listOf(Block, Always))
            assertNull(choices(app, secrets).afterLeaving())
    }

    @Test fun onlyALastingChoiceCanLeaveAPictureInRecentApps() {
        assertTrue(choices(Always).showsInRecents(secretOnScreen = false))
        assertFalse(choices(Always).showsInRecents(secretOnScreen = true))
        assertTrue(choices(Always, Always).showsInRecents(secretOnScreen = true))
        assertFalse(choices(Always, UntilLeaving).showsInRecents(secretOnScreen = true))
        assertFalse(choices(Always, hide = true).showsInRecents(secretOnScreen = false))
        assertFalse(choices(UntilLeaving).showsInRecents(secretOnScreen = false))
        assertFalse(choices(Block).showsInRecents(secretOnScreen = false))
    }
}
