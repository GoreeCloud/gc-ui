package com.goreecloud.ui.material3

import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.unit.sp
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test

class GoreeExpressiveTypographyTest {
    @Test fun allFifteenRolePairsRetainScalableMetricsAndDistinctEmphasis() {
        val t = GoreeExpressiveTypography
        val pairs = listOf(
            t.displayLarge to t.displayLargeEmphasized,
            t.displayMedium to t.displayMediumEmphasized,
            t.displaySmall to t.displaySmallEmphasized,
            t.headlineLarge to t.headlineLargeEmphasized,
            t.headlineMedium to t.headlineMediumEmphasized,
            t.headlineSmall to t.headlineSmallEmphasized,
            t.titleLarge to t.titleLargeEmphasized,
            t.titleMedium to t.titleMediumEmphasized,
            t.titleSmall to t.titleSmallEmphasized,
            t.bodyLarge to t.bodyLargeEmphasized,
            t.bodyMedium to t.bodyMediumEmphasized,
            t.bodySmall to t.bodySmallEmphasized,
            t.labelLarge to t.labelLargeEmphasized,
            t.labelMedium to t.labelMediumEmphasized,
            t.labelSmall to t.labelSmallEmphasized
        )
        assertEquals(15, pairs.size)
        for ((normal, emphasized) in pairs) {
            assertTrue(normal.fontSize.isSp)
            assertTrue(normal.lineHeight.isSp)
            assertTrue(normal.lineHeight.value > normal.fontSize.value)
            assertEquals(normal.fontSize, emphasized.fontSize)
            assertEquals(normal.lineHeight, emphasized.lineHeight)
            assertEquals(normal.fontFamily, emphasized.fontFamily)
            assertEquals(normal.letterSpacing, emphasized.letterSpacing)
            assertTrue(emphasized.fontWeight!!.weight > normal.fontWeight!!.weight)
        }
        assertEquals(16.sp, t.bodyLarge.fontSize)
        assertEquals(24.sp, t.bodyLarge.lineHeight)
        assertEquals(12.sp, t.bodySmall.fontSize)
        assertTrue(t.displayLarge.fontSize.value > t.headlineLarge.fontSize.value)
        assertTrue(t.headlineLarge.fontSize.value > t.titleLarge.fontSize.value)
    }
}
