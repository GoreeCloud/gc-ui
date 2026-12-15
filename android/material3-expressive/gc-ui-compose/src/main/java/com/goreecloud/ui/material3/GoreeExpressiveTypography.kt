package com.goreecloud.ui.material3

import androidx.compose.material3.Typography
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.sp

/**
 * GC UI Android type scale. Retains Material system font families and tracking;
 * uses scalable sp metrics and purposeful weight differences, not custom fonts.
 */
private fun role(base: TextStyle, size: Int, leading: Int, weight: Int): TextStyle =
    base.copy(fontSize = size.sp, lineHeight = leading.sp, fontWeight = FontWeight(weight))

val GoreeExpressiveTypography: Typography = Typography().let { base ->
    base.copy(
        displayLarge = role(base.displayLarge, 57, 64, 500),
        displayMedium = role(base.displayMedium, 45, 52, 500),
        displaySmall = role(base.displaySmall, 36, 44, 500),
        headlineLarge = role(base.headlineLarge, 32, 40, 600),
        headlineMedium = role(base.headlineMedium, 28, 36, 600),
        headlineSmall = role(base.headlineSmall, 24, 32, 600),
        titleLarge = role(base.titleLarge, 22, 28, 600),
        titleMedium = role(base.titleMedium, 16, 24, 600),
        titleSmall = role(base.titleSmall, 14, 20, 600),
        bodyLarge = role(base.bodyLarge, 16, 24, 400),
        bodyMedium = role(base.bodyMedium, 14, 20, 400),
        bodySmall = role(base.bodySmall, 12, 16, 400),
        labelLarge = role(base.labelLarge, 14, 20, 500),
        labelMedium = role(base.labelMedium, 12, 16, 500),
        labelSmall = role(base.labelSmall, 11, 16, 500),
        displayLargeEmphasized = role(base.displayLarge, 57, 64, 700),
        displayMediumEmphasized = role(base.displayMedium, 45, 52, 700),
        displaySmallEmphasized = role(base.displaySmall, 36, 44, 700),
        headlineLargeEmphasized = role(base.headlineLarge, 32, 40, 700),
        headlineMediumEmphasized = role(base.headlineMedium, 28, 36, 700),
        headlineSmallEmphasized = role(base.headlineSmall, 24, 32, 700),
        titleLargeEmphasized = role(base.titleLarge, 22, 28, 700),
        titleMediumEmphasized = role(base.titleMedium, 16, 24, 700),
        titleSmallEmphasized = role(base.titleSmall, 14, 20, 700),
        bodyLargeEmphasized = role(base.bodyLarge, 16, 24, 600),
        bodyMediumEmphasized = role(base.bodyMedium, 14, 20, 600),
        bodySmallEmphasized = role(base.bodySmall, 12, 16, 600),
        labelLargeEmphasized = role(base.labelLarge, 14, 20, 700),
        labelMediumEmphasized = role(base.labelMedium, 12, 16, 700),
        labelSmallEmphasized = role(base.labelSmall, 11, 16, 700)
    )
}
