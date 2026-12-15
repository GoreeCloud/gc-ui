package com.goreecloud.ui.multiplatform

import androidx.compose.ui.graphics.Color
import kotlin.test.assertTrue
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertNotEquals
import kotlin.test.assertFailsWith

class GoreeCloudTokensTest {
    @Test
    fun allCanonicalPalettesHaveDistinctDarkAndLightRoles() {
        for (accent in GoreeAccent.entries) {
            val light = GoreeCloudTokens.colors(accent, dark = false)
            val dark = GoreeCloudTokens.colors(accent, dark = true)
            assertNotEquals(light.canvas, dark.canvas)
            assertNotEquals(light.text, dark.text)
            assertEquals(light.brand, GoreeCloudTokens.scheme(accent, dark = false).primary)
            for (darkMode in listOf(false, true)) {
                val roles = GoreeCloudTokens.colors(accent, dark = darkMode)
                val scheme = GoreeCloudTokens.scheme(accent, dark = darkMode)
                assertEquals(roles.surface, scheme.surfaceContainerLow)
                assertEquals(roles.surface, scheme.surfaceContainerLowest)
                assertEquals(roles.tonalSurface, scheme.surfaceContainer)
                assertEquals(roles.tonalSurface, scheme.surfaceContainerHighest)
                assertEquals(roles.brandContainer, scheme.primaryContainer)
                assertEquals(roles.onBrandContainer, scheme.onPrimaryContainer)
                assertNotEquals(roles.positive, roles.onPositive)
                assertNotEquals(roles.negative, roles.onNegative)
            }
        }
    }

    @Test
    fun arbitraryAccentSeedsHaveReadableRoles() {
        for (seed in listOf(0xff000000, 0xffffffff, 0xffff00ff, 0xffffff00, 0xff00ffff, 0xffb13571, 0xff7449e0))
            for (dark in listOf(false, true)) {
                val raw = customColorRoles(Color(seed), dark)
                for (surface in listOf("canvas", "surface", "surface-tonal"))
                    assertTrue(colorContrast(raw.getValue("brand"), raw.getValue(surface)) >= 4.5)
                assertTrue(colorContrast(raw.getValue("brand"), raw.getValue("on-brand")) >= 4.5)
                assertTrue(colorContrast(raw.getValue("brand-container"), raw.getValue("on-brand-container")) >= 4.5)
                val roles = GoreeCloudTokens.colors(Color(seed), dark)
                val scheme = GoreeCloudTokens.scheme(Color(seed), dark)
                assertEquals(roles.brand, scheme.primary)
                assertEquals(roles.brandContainer, scheme.tertiaryContainer)
            }
        assertFailsWith<IllegalArgumentException> {
            GoreeCloudTokens.colors(Color(0x80ff00ff), false)
        }
    }

    @Test
    fun navigationContractRejectsMalformedInputAndDuplicateClicks() {
        val tabs = listOf(GoreeNavItem("home", "Home"), GoreeNavItem("search", "Search"), GoreeNavItem("settings", "Settings"))
        GoreeNavigationContract.validate(tabs, "home")
        assertEquals(false, GoreeNavigationContract.shouldNavigate("home", "home"))
        assertEquals(true, GoreeNavigationContract.shouldNavigate("home", "search"))
        assertFailsWith<IllegalArgumentException> { GoreeNavigationContract.validate(tabs, "missing") }
        assertFailsWith<IllegalArgumentException> { GoreeNavigationContract.validate(tabs + GoreeNavItem("home", "Again"), "home") }
        assertFailsWith<IllegalArgumentException> { GoreeNavigationContract.validate(tabs.take(2), "home") }
        assertFailsWith<IllegalArgumentException> { GoreeNavigationContract.validate(tabs.mapIndexed { i, t -> if (i == 0) t.copy(label = " ") else t }, "home") }
    }
}
