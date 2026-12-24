package com.goreecloud.ui.material3

import android.os.Build
import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.unit.dp

/** Legacy compatibility identifiers, not a color allowlist. Prefer the customAccent overload. */
enum class GoreeAccent(val id: String) {
    Iris("iris"), Lagoon("lagoon"), Ember("ember"), Moss("moss"), Neutral("neutral")
}

/** The theme's colors, for reading only. The theme creates them, so a later version can add a color safely. */
@Immutable
@ConsistentCopyVisibility
data class GoreeSemanticColors internal constructor(
    val canvas: Color, val surface: Color, val tonalSurface: Color,
    val lensSolid: Color, val positive: Color, val onPositive: Color,
    val warning: Color, val onWarning: Color, val negative: Color,
    val onNegative: Color, val focusRing: Color
)

private val LocalGoreeColors = staticCompositionLocalOf<GoreeSemanticColors> {
    error("GoreeCloudExpressiveTheme must wrap its UI")
}
object GoreeCloudTheme {
    val colors: GoreeSemanticColors
        @Composable get() = LocalGoreeColors.current
}

private val GoreeShapes = Shapes(
    extraSmall = RoundedCornerShape(GeneratedGoreePalettes.radiusSM.dp),
    small = RoundedCornerShape(GeneratedGoreePalettes.radiusSM.dp),
    medium = RoundedCornerShape(GeneratedGoreePalettes.radiusMD.dp),
    large = RoundedCornerShape(GeneratedGoreePalettes.radiusLG.dp),
    extraLarge = RoundedCornerShape(GeneratedGoreePalettes.radiusXL.dp)
)

internal fun paletteScheme(accent: GoreeAccent, dark: Boolean): ColorScheme {
    val t = GeneratedGoreePalettes.palettes.getValue(accent.id + "/" + if (dark) "dark" else "light")
    val opposite = GeneratedGoreePalettes.palettes.getValue(accent.id + "/" + if (dark) "light" else "dark")
    val fixed = GeneratedGoreePalettes.palettes.getValue(accent.id + "/light")
    return semanticScheme(t, opposite, fixed, dark)
}

internal fun semanticScheme(
    t: Map<String, Long>, opposite: Map<String, Long>, fixed: Map<String, Long>, dark: Boolean
): ColorScheme {
    fun inverse(role: String) = Color(opposite.getValue(role))
    fun f(role: String) = Color(fixed.getValue(role))
    fun c(role: String) = Color(t.getValue(role))
    val base = if (dark) darkColorScheme() else lightColorScheme()
    // No invented tertiary/secondary palette: GC UI only publishes brand roles.
    return base.copy(
        primary = c("brand"), onPrimary = c("on-brand"),
        primaryContainer = c("brand-container"),
        onPrimaryContainer = c("on-brand-container"),
        secondary = c("brand"), onSecondary = c("on-brand"),
        secondaryContainer = c("brand-container"),
        onSecondaryContainer = c("on-brand-container"),
        tertiary = c("brand"), onTertiary = c("on-brand"),
        tertiaryContainer = c("brand-container"), onTertiaryContainer = c("on-brand-container"),
        inversePrimary = inverse("brand"), inverseSurface = inverse("surface"),
        inverseOnSurface = inverse("text"),
        background = c("canvas"), onBackground = c("text"),
        surface = c("surface"), onSurface = c("text"),
        surfaceVariant = c("surface-tonal"), onSurfaceVariant = c("text-soft"),
        // Material 3 Expressive reads container roles for many surfaces.
        // Always use GC UI's canonical colors, not library defaults.
        surfaceContainerLowest = c("surface"),
        surfaceContainerLow = c("surface"),
        surfaceContainer = c("surface-tonal"),
        surfaceContainerHigh = c("surface-tonal"),
        surfaceContainerHighest = c("surface-tonal"),
        outline = c("outline"), outlineVariant = c("outline-soft"),
        error = c("negative"), onError = c("on-negative"),
        errorContainer = c("negative"), onErrorContainer = c("on-negative"),
        surfaceBright = if (dark) c("surface-tonal") else c("surface"),
        surfaceDim = if (dark) c("canvas") else c("surface-tonal"),
        scrim = c("scrim"),
        primaryFixed = f("brand-container"), primaryFixedDim = f("brand-container"),
        onPrimaryFixed = f("on-brand-container"), onPrimaryFixedVariant = f("on-brand-container"),
        secondaryFixed = f("brand-container"), secondaryFixedDim = f("brand-container"),
        onSecondaryFixed = f("on-brand-container"), onSecondaryFixedVariant = f("on-brand-container"),
        tertiaryFixed = f("brand-container"), tertiaryFixedDim = f("brand-container"),
        onTertiaryFixed = f("on-brand-container"), onTertiaryFixedVariant = f("on-brand-container"),
        surfaceTint = c("brand")
    )
}

/**
 * Android Material 3 Expressive, driven by canonical GoreeCloud UI semantic tokens.
 * Dynamic wallpaper color is opt-in; reduced motion must be sourced from user/system
 * preferences by the consuming application. Explicit reduction snaps theme motion
 * to its final state. No storage, network or tracking here.
 */
@Composable
fun GoreeCloudExpressiveTheme(
    darkTheme: Boolean = isSystemInDarkTheme(),
    accent: GoreeAccent = GoreeAccent.Lagoon,
    dynamicWallpaperColors: Boolean = false,
    reduceMotion: Boolean = false,
    content: @Composable () -> Unit
) {
    val context = LocalContext.current
    val t = remember(accent, darkTheme) {
        GeneratedGoreePalettes.palettes.getValue(accent.id + "/" + if (darkTheme) "dark" else "light")
    }
    val scheme = if (dynamicWallpaperColors && Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
        if (darkTheme) dynamicDarkColorScheme(context) else dynamicLightColorScheme(context)
    } else remember(accent, darkTheme) { paletteScheme(accent, darkTheme) }
    GoreeThemeHost(t, scheme, reduceMotion, content)
}

/** Any opaque sRGB accent seed; derives readable tonal roles without preset membership. */
@Composable
fun GoreeCloudExpressiveTheme(
    customAccent: Color,
    darkTheme: Boolean = isSystemInDarkTheme(),
    reduceMotion: Boolean = false,
    content: @Composable () -> Unit
) {
    val light = remember(customAccent) { customColorRoles(customAccent, false) }
    val dark = remember(customAccent) { customColorRoles(customAccent, true) }
    val t = if (darkTheme) dark else light
    val scheme = remember(light, dark, darkTheme) {
        semanticScheme(t, if (darkTheme) light else dark, light, darkTheme)
    }
    GoreeThemeHost(t, scheme, reduceMotion, content)
}

@Composable
private fun GoreeThemeHost(
    t: Map<String, Long>, scheme: ColorScheme, reduceMotion: Boolean,
    content: @Composable () -> Unit
) {
    fun c(role: String) = Color(t.getValue(role))
    val colors = remember(t) {
        GoreeSemanticColors(
            c("canvas"), c("surface"), c("surface-tonal"), c("lens-solid"),
            c("positive"), c("on-positive"), c("warning"), c("on-warning"),
            c("negative"), c("on-negative"), c("focus-ring")
        )
    }
    CompositionLocalProvider(LocalGoreeColors provides colors) {
        MaterialTheme(
            colorScheme = scheme,
            typography = GoreeExpressiveTypography,
            shapes = GoreeShapes,
            motionScheme = GoreeMotion.scheme(reduceMotion),
            content = content
        )
    }
}
