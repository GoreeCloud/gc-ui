package com.goreecloud.ui.material3

import androidx.compose.animation.core.SnapSpec
import androidx.compose.material3.MotionScheme
import org.junit.Assert.assertTrue
import org.junit.Assert.assertFalse
import org.junit.Assert.assertSame
import org.junit.Test

class GoreeMotionTest {
    private fun specs(scheme: MotionScheme) = listOf(
        scheme.defaultSpatialSpec<Float>(), scheme.fastSpatialSpec<Float>(),
        scheme.slowSpatialSpec<Float>(), scheme.defaultEffectsSpec<Float>(),
        scheme.fastEffectsSpec<Float>(), scheme.slowEffectsSpec<Float>()
    )

    @Test fun explicitReductionUsesImmediateSpecsInAllSixChannels() {
        val scheme = GoreeMotion.scheme(true)
        for (spec in specs(scheme)) {
            assertTrue(spec is SnapSpec<*>)
            assertTrue((spec as SnapSpec<*>).delay == 0)
        }
        assertSame(scheme, GoreeMotion.scheme(true))
    }

    @Test fun defaultMotionKeepsExpressiveInterpolation() {
        val scheme = GoreeMotion.scheme(false)
        for (spec in specs(scheme)) assertFalse(spec is SnapSpec<*>)
        assertSame(scheme, GoreeMotion.scheme(false))
    }
}
