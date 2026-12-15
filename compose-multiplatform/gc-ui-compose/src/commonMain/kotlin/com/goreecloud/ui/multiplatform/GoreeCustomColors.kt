package com.goreecloud.ui.multiplatform

import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.toArgb
import kotlin.math.pow
import kotlin.math.roundToInt

private fun opaque(color: Color): Long = color.toArgb().toLong() and 0xffffffffL
private fun channel(color: Long, shift: Int): Int = ((color shr shift) and 255).toInt()
private fun mix(a: Long, b: Long, weight: Double): Long {
    var result = 0xff000000L
    for (shift in listOf(16, 8, 0)) {
        val value = (channel(a, shift) * (1 - weight) + channel(b, shift) * weight).roundToInt()
        result = result or (value.toLong() shl shift)
    }
    return result
}
private fun luminance(color: Long): Double {
    fun linear(shift: Int): Double {
        val c = channel(color, shift) / 255.0
        return if (c <= 0.04045) c / 12.92 else ((c + 0.055) / 1.055).pow(2.4)
    }
    return 0.2126 * linear(16) + 0.7152 * linear(8) + 0.0722 * linear(0)
}
internal fun colorContrast(a: Long, b: Long): Double {
    val x = luminance(a)
    val y = luminance(b)
    return (maxOf(x, y) + 0.05) / (minOf(x, y) + 0.05)
}

/** Arbitrary opaque seed, adjusted for readable semantic action roles.
 * Non-brand roles use the existing neutral reference values, not a hue allowlist.
 */
internal fun customColorRoles(seed: Color, dark: Boolean): Map<String, Long> {
    require(seed != Color.Unspecified && seed.alpha == 1f) { "Supply an opaque accent seed" }
    val roles = GeneratedGoreePalettes.palettes.getValue("neutral/" + if (dark) "dark" else "light").toMutableMap()
    val backgrounds = listOf("canvas", "surface", "surface-tonal").map(roles::getValue)
    val black = 0xff000000L
    val white = 0xffffffffL
    val source = opaque(seed)
    val endpoint = if (dark) white else black
    // Keep the seed unchanged when it already contrasts with every reading surface.
    val brand = (0..100).asSequence().map { mix(source, endpoint, it / 100.0) }
        .first { candidate -> backgrounds.all { colorContrast(candidate, it) >= 4.5 } }
    fun foreground(background: Long): Long =
        if (colorContrast(black, background) >= colorContrast(white, background)) black else white
    val container = mix(brand, roles.getValue("surface"), 0.80)
    roles["brand"] = brand
    roles["on-brand"] = foreground(brand)
    roles["brand-container"] = container
    roles["on-brand-container"] = foreground(container)
    return roles.toMap()
}
