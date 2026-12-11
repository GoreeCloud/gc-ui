package com.goreecloud.ui.multiplatform

import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertFailsWith
import kotlin.test.assertTrue

class GoreeTaskFeedbackTest {
    @Test
    fun measuredWorkAndConfirmedCompletion() {
        assertEquals(.25f, GoreeTaskFeedback(GoreeFeedbackPhase.Working, 1, 4).fraction)
        assertEquals(1f, GoreeTaskFeedback(GoreeFeedbackPhase.Complete, 4, 4, true).fraction)
        assertEquals(1f, GoreeTaskFeedback(GoreeFeedbackPhase.Complete, confirmed = true).fraction)
        assertFailsWith<IllegalArgumentException> { GoreeTaskFeedback(GoreeFeedbackPhase.Complete) }
        assertFailsWith<IllegalArgumentException> { GoreeTaskFeedback(GoreeFeedbackPhase.Complete, 1, 4, true) }
    }

    @Test
    fun incompleteLongMeasurementsDoNotRoundToFull() {
        assertTrue(GoreeTaskFeedback(GoreeFeedbackPhase.Working, Long.MAX_VALUE - 1, Long.MAX_VALUE).fraction!! < 1f)
        assertEquals(0f, GoreeTaskFeedback(GoreeFeedbackPhase.Working, 0, Long.MAX_VALUE).fraction)
    }

    @Test
    fun invalidMeasurementsRejected() {
        for ((done, total) in listOf(null to 4L, 1L to null, -1L to 4L, 5L to 4L, 0L to 0L)) {
            assertFailsWith<IllegalArgumentException> { GoreeTaskFeedback(GoreeFeedbackPhase.Working, done, total) }
        }
    }

    @Test
    fun unknownDurationAnimationOnlyDuringActiveUnreducedWork() {
        for (phase in GoreeFeedbackPhase.entries) {
            val state = GoreeTaskFeedback(phase, confirmed = phase == GoreeFeedbackPhase.Complete)
            assertEquals(phase == GoreeFeedbackPhase.Working, state.showIndeterminate(false))
            assertEquals(false, state.showIndeterminate(true))
        }
        assertEquals(false, GoreeTaskFeedback(GoreeFeedbackPhase.Working, 1, 3).showIndeterminate(false))
    }
}
