package com.goreecloud.ui.material3

import org.junit.Assert.assertEquals
import org.junit.Assert.assertNotEquals
import org.junit.Assert.assertNull
import androidx.compose.ui.text.style.TextDirection
import org.junit.Assert.assertThrows
import org.junit.Test

class GoreeUnavailableFeatureTest {
    @Test fun allUnfinishedStatesPreserveCallerLocalizedCopy() {
        for (state in GoreeUnavailableState.entries) {
            val feature = GoreeUnavailableFeature(state, "Sync", "Status", "Explanation")
            assertEquals(state, feature.state)
            assertEquals("Sync", feature.label)
            assertEquals("Status", feature.status)
            assertEquals("Explanation", feature.message)
        }
    }

    @Test fun rejectsBlankVisibleAndFeedbackText() {
        for (blank in listOf("", " ", "\t")) {
            assertThrows(IllegalArgumentException::class.java) {
                GoreeUnavailableFeature(GoreeUnavailableState.Planned, blank, "Soon", "Explanation")
            }
            assertThrows(IllegalArgumentException::class.java) {
                GoreeUnavailableFeature(GoreeUnavailableState.Planned, "Sync", blank, "Explanation")
            }
            assertThrows(IllegalArgumentException::class.java) {
                GoreeUnavailableFeature(GoreeUnavailableState.Planned, "Sync", "Soon", blank)
            }
        }
    }

    @Test fun optionalDirectionPreservesCopyAndResetsFeedbackIdentity() {
        val ambient = GoreeUnavailableFeature(GoreeUnavailableState.InDevelopment,
            "Backup automation", "In Development", "Backup automation is in development.")
        assertNull(ambient.copyDirection)
        val english = ambient.copy(copyDirection = TextDirection.Ltr)
        val arabic = ambient.copy(label = "النسخ الاحتياطي", status = "قيد التطوير",
            message = "النسخ الاحتياطي قيد التطوير.", copyDirection = TextDirection.Rtl)
        assertEquals(TextDirection.Ltr, english.copyDirection)
        assertEquals(TextDirection.Rtl, arabic.copyDirection)
        assertEquals(ambient.message, english.message)
        assertNotEquals(ambient, english)
        assertNotEquals(english, arabic)
    }

    @Test fun changedStateOrCopyProducesNewFeedbackIdentity() {
        val planned = GoreeUnavailableFeature(GoreeUnavailableState.Planned, "Sync", "Coming Soon", "Not available yet")
        assertNotEquals(planned, planned.copy(state = GoreeUnavailableState.InDevelopment))
        assertNotEquals(planned, planned.copy(label = "Export"))
        assertNotEquals(planned, planned.copy(status = "In Development"))
        assertNotEquals(planned, planned.copy(message = "Development underway"))
        assertEquals(planned, planned.copy())
    }
}
