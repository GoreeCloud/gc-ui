package com.goreecloud.ui.material3

import org.junit.Test

class GoreeExpressiveControlsTest {
    @Test fun validControlsAccepted() {
        validateControlLabel("Save")
        validateSegments(listOf(GoreeSegment("a", "First"), GoreeSegment("b", "Second")), "a")
        validateSlider(0f, 0f..1f, 0)
        validateSlider(1f, 0f..1f, 3)
    }
    @Test(expected = IllegalArgumentException::class)
    fun emptyLabelRejected() = validateControlLabel(" ")
    @Test(expected = IllegalArgumentException::class)
    fun duplicateSegmentRejected() = validateSegments(listOf(GoreeSegment("a", "First"), GoreeSegment("a", "Second")), "a")
    @Test(expected = IllegalArgumentException::class)
    fun unknownSelectionRejected() = validateSegments(listOf(GoreeSegment("a", "First"), GoreeSegment("b", "Second")), "c")
    @Test(expected = IllegalArgumentException::class)
    fun invalidValueRejected() = validateSlider(Float.NaN, 0f..1f, 0)
    @Test(expected = IllegalArgumentException::class)
    fun reversedRangeRejected() = validateSlider(0f, 1f..0f, 0)
    @Test(expected = IllegalArgumentException::class)
    fun negativeStepsRejected() = validateSlider(0f, 0f..1f, -1)
}
