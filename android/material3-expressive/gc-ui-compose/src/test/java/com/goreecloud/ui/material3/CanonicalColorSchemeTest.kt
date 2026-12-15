package com.goreecloud.ui.material3

import androidx.compose.ui.graphics.Color
import org.junit.Assert.assertEquals
import org.junit.Test

class CanonicalColorSchemeTest {
    @Test fun allMaterialRolesUseCanonicalTokensInBothAppearances() {
        assertEquals(setOf("iris", "lagoon", "ember", "moss", "neutral"), GoreeAccent.entries.map { it.id }.toSet())
        for (accent in GoreeAccent.entries) for (dark in listOf(false, true)) {
            val mode = if (dark) "dark" else "light"
            val other = if (dark) "light" else "dark"
            fun c(role: String, appearance: String = mode) =
                Color(GeneratedGoreePalettes.palettes.getValue("${accent.id}/$appearance").getValue(role))
            val s = paletteScheme(accent, dark)
            val pairs = listOf(
                s.primary to c("brand"), s.onPrimary to c("on-brand"),
                s.primaryContainer to c("brand-container"), s.onPrimaryContainer to c("on-brand-container"),
                s.secondary to c("brand"), s.onSecondary to c("on-brand"),
                s.secondaryContainer to c("brand-container"), s.onSecondaryContainer to c("on-brand-container"),
                s.tertiary to c("brand"), s.onTertiary to c("on-brand"),
                s.tertiaryContainer to c("brand-container"), s.onTertiaryContainer to c("on-brand-container"),
                s.inversePrimary to c("brand", other), s.inverseSurface to c("surface", other),
                s.inverseOnSurface to c("text", other),
                s.error to c("negative"), s.onError to c("on-negative"),
                s.errorContainer to c("negative"), s.onErrorContainer to c("on-negative"),
                s.background to c("canvas"), s.onBackground to c("text"),
                s.surface to c("surface"), s.onSurface to c("text"),
                s.surfaceVariant to c("surface-tonal"), s.onSurfaceVariant to c("text-soft"),
                s.surfaceTint to c("brand"), s.scrim to c("scrim"),
                s.surfaceBright to c(if (dark) "surface-tonal" else "surface"),
                s.surfaceDim to c(if (dark) "canvas" else "surface-tonal"),
                s.outline to c("outline"), s.outlineVariant to c("outline-soft"),
                s.surfaceContainerLowest to c("surface"), s.surfaceContainerLow to c("surface"),
                s.surfaceContainer to c("surface-tonal"), s.surfaceContainerHigh to c("surface-tonal"),
                s.surfaceContainerHighest to c("surface-tonal"),
                s.primaryFixed to c("brand-container", "light"), s.primaryFixedDim to c("brand-container", "light"),
                s.onPrimaryFixed to c("on-brand-container", "light"), s.onPrimaryFixedVariant to c("on-brand-container", "light"),
                s.secondaryFixed to c("brand-container", "light"), s.secondaryFixedDim to c("brand-container", "light"),
                s.onSecondaryFixed to c("on-brand-container", "light"), s.onSecondaryFixedVariant to c("on-brand-container", "light"),
                s.tertiaryFixed to c("brand-container", "light"), s.tertiaryFixedDim to c("brand-container", "light"),
                s.onTertiaryFixed to c("on-brand-container", "light"), s.onTertiaryFixedVariant to c("on-brand-container", "light")
            )
            pairs.forEachIndexed { index, (actual, expected) ->
                assertEquals("${accent.id}/$mode role $index", expected, actual)
            }
        }
    }
}
