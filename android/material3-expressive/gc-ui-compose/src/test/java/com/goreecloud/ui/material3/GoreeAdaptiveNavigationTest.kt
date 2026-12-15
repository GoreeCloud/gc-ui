package com.goreecloud.ui.material3

import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import org.junit.Assert.assertEquals
import org.junit.Test

class GoreeAdaptiveNavigationTest {
    @Test fun compactOrShortWindowsUseBottomNavigation() {
        assertEquals(GoreeNavigationLayout.Bottom, goreeNavigationLayout(360.dp, 800.dp))
        assertEquals(GoreeNavigationLayout.Bottom, goreeNavigationLayout(800.dp, 360.dp))
        assertEquals(GoreeNavigationLayout.Bottom, goreeNavigationLayout(599.dp, 800.dp))
        assertEquals(GoreeNavigationLayout.Bottom, goreeNavigationLayout(800.dp, 599.dp))
    }
    @Test fun boundedLargeWindowsCanUseRail() {
        assertEquals(GoreeNavigationLayout.Rail, goreeNavigationLayout(600.dp, 600.dp))
        assertEquals(GoreeNavigationLayout.Rail, goreeNavigationLayout(840.dp, 900.dp, 1.3f))
        assertEquals(GoreeNavigationLayout.Bottom, goreeNavigationLayout(840.dp, 900.dp, 1.31f))
        assertEquals(GoreeNavigationLayout.Bottom, goreeNavigationLayout(840.dp, 900.dp, preferBottom = true))
        assertEquals(GoreeNavigationLayout.Bottom, goreeNavigationLayout(Dp.Infinity, 900.dp))
    }
    @Test(expected = IllegalArgumentException::class)
    fun invalidScaleRejected() { goreeNavigationLayout(800.dp, 800.dp, Float.NaN) }
    @Test(expected = IllegalArgumentException::class)
    fun invalidWidthRejected() { goreeNavigationLayout((-1).dp, 800.dp) }
}
