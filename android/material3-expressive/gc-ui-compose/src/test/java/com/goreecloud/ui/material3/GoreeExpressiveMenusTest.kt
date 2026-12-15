package com.goreecloud.ui.material3

import org.junit.Assert.*
import org.junit.Test

class GoreeExpressiveMenusTest {
    private val actions = listOf(
        GoreeMenuAction("theme", "Appearance", "Change dark mode"),
        GoreeMenuAction("sync", "Sync", "Refresh files", enabled = false),
        GoreeMenuAction("delete", "Delete", destructive = true)
    )
    @Test fun searchMatchesLabelsAndDescriptions() {
        assertEquals(listOf("theme"), filterMenuActions(actions, " appearance DARK ").map { it.id })
        assertEquals(listOf("sync"), filterMenuActions(actions, "files").map { it.id })
    }
    @Test fun searchPreservesOrderAndState() {
        assertEquals(actions, filterMenuActions(actions, " "))
        assertFalse(filterMenuActions(actions, "sync").single().enabled)
        assertTrue(filterMenuActions(actions, "delete").single().destructive)
        assertTrue(filterMenuActions(actions, "unknown").isEmpty())
    }
    @Test(expected = IllegalArgumentException::class)
    fun duplicateIdsRejected() = validateMenuActions(actions + actions.first())
    @Test(expected = IllegalArgumentException::class)
    fun missingLabelRejected() = validateMenuActions(listOf(GoreeMenuAction("x", " ")))
    @Test fun emptyMenuAllowed() = validateMenuActions(emptyList())
}
