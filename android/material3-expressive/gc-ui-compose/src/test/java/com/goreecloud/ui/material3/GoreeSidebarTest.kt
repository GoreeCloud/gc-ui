package com.goreecloud.ui.material3

import androidx.compose.ui.unit.dp
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test

class GoreeSidebarTest {
    @Test fun `a sidebar has its drawn width and leaves 56 dp of the page free`() {
        assertEquals(312.dp, sidebarWidth(GoreeSidebarLayout.Tall, 412.dp, 1f))
        assertEquals(326.dp, sidebarWidth(GoreeSidebarLayout.Columns, 412.dp, 1f))
        assertEquals(100.dp, sidebarWidth(GoreeSidebarLayout.Slim, 412.dp, 1f))
        for (layout in GoreeSidebarLayout.entries) for (screen in listOf(280.dp, 320.dp, 412.dp)) for (font in listOf(0.85f, 1f, 1.3f, 2f)) {
            val width = sidebarWidth(layout, screen, font)
            assertTrue("$layout $screen $font", width >= 0.dp && screen - width - 8.dp >= 56.dp)
        }
    }

    @Test fun `larger text gets a wider sidebar while there is room, and smaller text does not shrink it`() {
        assertEquals(200.dp, sidebarWidth(GoreeSidebarLayout.Slim, 412.dp, 2f))
        assertEquals(100.dp, sidebarWidth(GoreeSidebarLayout.Slim, 412.dp, 0.85f))
        assertEquals(348.dp, sidebarWidth(GoreeSidebarLayout.Tall, 412.dp, 2f))
        assertEquals("a window without room is not a crash", 0.dp, sidebarWidth(GoreeSidebarLayout.Tall, 40.dp, 1f))
    }

    @Test fun `frosted glass is the first look, so an app that is unsure gets it`() {
        assertEquals(GoreeSidebarLook.Glass, GoreeSidebarLook.entries.first())
    }
}
