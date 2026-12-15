package com.goreecloud.ui.material3

import androidx.compose.animation.core.FiniteAnimationSpec
import androidx.compose.animation.core.animateDpAsState
import androidx.compose.animation.core.snap
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.MotionScheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp

/**
 * Shared native motion policy. Expressive uses Material's spatial/effect springs;
 * explicit reduction removes interpolation instead of substituting slower motion.
 */
object GoreeMotion {
    private val expressive = MotionScheme.expressive()
    private val reduced = object : MotionScheme {
        override fun <T> defaultSpatialSpec(): FiniteAnimationSpec<T> = snap()
        override fun <T> fastSpatialSpec(): FiniteAnimationSpec<T> = snap()
        override fun <T> slowSpatialSpec(): FiniteAnimationSpec<T> = snap()
        override fun <T> defaultEffectsSpec(): FiniteAnimationSpec<T> = snap()
        override fun <T> fastEffectsSpec(): FiniteAnimationSpec<T> = snap()
        override fun <T> slowEffectsSpec(): FiniteAnimationSpec<T> = snap()
    }

    fun scheme(reduceMotion: Boolean): MotionScheme = if (reduceMotion) reduced else expressive
}

/**
 * A shape-only state transition. The caller owns state, semantics, focus and
 * actions; this helper never changes hit targets, layout or navigation.
 * Use under GoreeCloudExpressiveTheme to inherit its motion policy.
 */
@Composable
fun goreeAnimatedShape(
    emphasized: Boolean,
    restingRadius: Dp = 18.dp,
    emphasizedRadius: Dp = 26.dp
): RoundedCornerShape {
    require(restingRadius.value.isFinite() && restingRadius >= 0.dp)
    require(emphasizedRadius.value.isFinite() && emphasizedRadius >= 0.dp)
    val radius by animateDpAsState(
        targetValue = if (emphasized) emphasizedRadius else restingRadius,
        animationSpec = MaterialTheme.motionScheme.fastSpatialSpec<Dp>(),
        label = "GoreeCloud shape"
    )
    // Spatial springs can overshoot; a corner may never be negative.
    return RoundedCornerShape(radius.coerceAtLeast(0.dp))
}
