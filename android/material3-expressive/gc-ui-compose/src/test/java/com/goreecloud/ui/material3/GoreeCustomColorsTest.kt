package com.goreecloud.ui.material3

import androidx.compose.ui.graphics.Color
import org.junit.Assert.*
import org.junit.Test

class GoreeCustomColorsTest {
    @Test fun arbitrarySeedsDeriveReadableRolesInBothAppearances() {
        // Representative samples, not official palettes or allowed-hue categories.
        val seeds = listOf(0xff000000, 0xffffffff, 0xffff00ff, 0xffffff00,
            0xff00ffff, 0xffff0000, 0xff00ff00, 0xff0000ff, 0xffb13571,
            0xffd19a00, 0xff7449e0)
        for (seed in seeds) for (dark in listOf(false, true)) {
            val roles = customColorRoles(Color(seed), dark)
            for (surface in listOf("canvas", "surface", "surface-tonal"))
                assertTrue(colorContrast(roles.getValue("brand"), roles.getValue(surface)) >= 4.5)
            assertTrue(colorContrast(roles.getValue("brand"), roles.getValue("on-brand")) >= 4.5)
            assertTrue(colorContrast(roles.getValue("brand-container"), roles.getValue("on-brand-container")) >= 4.5)
            val other = customColorRoles(Color(seed), !dark)
            val light = if (dark) other else roles
            val scheme = semanticScheme(roles, other, light, dark)
            assertEquals(Color(roles.getValue("brand")), scheme.primary)
            assertEquals(scheme.primary, scheme.secondary)
            assertEquals(Color(other.getValue("brand")), scheme.inversePrimary)
            assertEquals(Color(light.getValue("brand-container")), scheme.primaryFixed)
        }
    }
    @Test fun seedAlreadyReadableIsPreserved() {
        val seed = 0xffb13571L
        val roles = customColorRoles(Color(seed), false)
        assertEquals(seed, roles.getValue("brand"))
    }
    @Test(expected = IllegalArgumentException::class)
    fun translucentSeedRequiresExplicitOpaqueBase() {
        customColorRoles(Color(0x80ff00ff), false)
    }
}
