package com.goreecloud.ui.material3

import androidx.compose.material3.ColorScheme
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.compositeOver
import androidx.compose.ui.graphics.luminance
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class GoreeFrostedGlassTest {
    private fun contrast(a: Color, b: Color): Float {
        val (dark, light) = listOf(a.luminance(), b.luminance()).sorted()
        return (light + 0.05f) / (dark + 0.05f)
    }

    /** Pure black and pure white behind the glass are the hardest cases for text. */
    private fun hardest(text: Color, scheme: ColorScheme, lens: Color, density: GoreeGlassDensity) = listOf(Color.Black, Color.White)
        .minOf { contrast(text, glassColor(scheme, lens, density).copy(alpha = density.solidPart).compositeOver(it)) }

    @Test fun textStaysReadableOverAnyBackground() {
        for (accent in GoreeAccent.entries) for (dark in listOf(false, true)) {
            val scheme = paletteScheme(accent, dark)
            val lens = Color(GeneratedGoreePalettes.palettes.getValue(accent.id + if (dark) "/dark" else "/light").getValue("lens-solid"))
            val where = "$accent dark=$dark"
            assertTrue(where, hardest(scheme.onSurface, scheme, lens, GoreeGlassDensity.Bar) >= 4.5f)
            for (text in listOf(scheme.onSurface, scheme.onSurfaceVariant, scheme.primary, scheme.error)) {
                val found = hardest(text, scheme, lens, GoreeGlassDensity.Panel)
                assertTrue("$where $found", found >= 4.5f)
            }
        }
    }

    @Test fun glassIsSolidWhereItCannotOrShouldNotShow() {
        assertTrue(glassAllowed(31, savingBattery = false, contrast = 0f, highContrastText = false))
        assertFalse("before Android 12", glassAllowed(30, false, 0f, false))
        assertFalse("battery saver", glassAllowed(37, true, 0f, false))
        assertFalse("more contrast", glassAllowed(37, false, 0.5f, false))
        assertFalse("high contrast text", glassAllowed(37, false, 0f, true))
        assertTrue("less contrast is not a request for solid", glassAllowed(37, false, -0.5f, false))
    }

    @Test fun theSavedChoiceWinsOverTheStartingPoint() {
        assertFalse(readGlassChoice(emptyMap<String, Any>(), startsOn = false))
        assertTrue(readGlassChoice(emptyMap<String, Any>(), startsOn = true))
        assertFalse(readGlassChoice(mapOf("on" to false), startsOn = true))
        assertEquals("unreadable counts as no choice", true, readGlassChoice(mapOf("on" to "yes"), startsOn = true))
    }
}
