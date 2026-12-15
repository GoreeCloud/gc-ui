package com.goreecloud.ui.material3

import androidx.compose.ui.text.TextRange
import androidx.compose.ui.text.input.TextFieldValue
import org.junit.Assert.*
import org.junit.Test

class GoreeExpressiveTextControlsTest {
    @Test fun explicitActionsRequireNonBlankCommittedText() {
        assertTrue(textActionReady(TextFieldValue("hello"), true, false))
        assertFalse(textActionReady(TextFieldValue("   "), true, false))
        assertFalse(textActionReady(TextFieldValue("hello", composition = TextRange(0, 2)), true, false))
    }
    @Test fun pendingOrDisabledActionsAreBlocked() {
        assertFalse(textActionReady(TextFieldValue("hello"), false, false))
        assertFalse(textActionReady(TextFieldValue("hello"), true, true))
    }
    @Test fun lengthCountsUnicodeCodePointsNotUtf16Units() {
        assertEquals(0, draftLength(""))
        assertEquals(3, draftLength("a\uD83D\uDE00b"))
        assertEquals(2, draftLength("e\u0301"))
    }
}
