package com.goreecloud.ui.multiplatform

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.sizeIn
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.LinearProgressIndicator
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.semantics.ProgressBarRangeInfo
import androidx.compose.ui.semantics.progressBarRangeInfo
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.dp

/**
 * Content-first task feedback under the consumer's existing Material theme.
 * Caller supplies localized truthful labels, actual recovery callbacks and
 * OS motion/contrast preferences. No task execution or notification delivery.
 * Static unknown-duration feedback is the conservative default.
 */
@Composable
fun GoreeCloudTaskFeedback(
    state: GoreeTaskFeedback,
    label: String,
    status: String,
    modifier: Modifier = Modifier,
    reducedMotion: Boolean = true,
    highContrast: Boolean = false,
    actionLabel: String? = null,
    onAction: (() -> Unit)? = null
) {
    require(label.isNotBlank() && status.isNotBlank()) { "Meaningful feedback labels required" }
    require((actionLabel == null) == (onAction == null) && (actionLabel == null || actionLabel.isNotBlank())) {
        "Recovery action needs a label and callback"
    }
    val scheme = MaterialTheme.colorScheme
    val color = if (state.phase == GoreeFeedbackPhase.Failed) scheme.error else scheme.primary
    val track = if (highContrast) scheme.surface else scheme.outlineVariant
    val shape = RoundedCornerShape(4.dp)
    val fraction = state.fraction
    Column(modifier = modifier, verticalArrangement = Arrangement.spacedBy(6.dp)) {
        Text(label, style = MaterialTheme.typography.titleSmall)
        Text(status, color = if (state.phase == GoreeFeedbackPhase.Failed) scheme.error else scheme.onSurface)
        if (state.done != null && state.total != null) {
            Text("${state.done} / ${state.total}", style = MaterialTheme.typography.bodySmall)
        }
        if (fraction != null) {
            // Determinate drawing is static, including when reduced motion is requested.
            Box(Modifier.fillMaxWidth().height(if (highContrast) 8.dp else 6.dp)
                .semantics { progressBarRangeInfo = ProgressBarRangeInfo(fraction, 0f..1f) }
                .then(if (highContrast) Modifier.border(1.dp, scheme.onSurface, shape).padding(1.dp) else Modifier)
                .clip(shape).background(track)) {
                Box(Modifier.fillMaxWidth(fraction).fillMaxHeight().background(color))
            }
        } else if (state.showIndeterminate(reducedMotion)) {
            Box(Modifier.fillMaxWidth().height(if (highContrast) 8.dp else 6.dp)
                .then(if (highContrast) Modifier.border(1.dp, scheme.onSurface, shape).padding(1.dp) else Modifier)) {
                LinearProgressIndicator(
                    modifier = Modifier.fillMaxWidth().fillMaxHeight().clip(shape),
                    color = color, trackColor = track
                )
            }
        }
        if (onAction != null && actionLabel != null) {
            TextButton(onClick = onAction, modifier = Modifier.sizeIn(minWidth = 48.dp, minHeight = 48.dp)) {
                Text(actionLabel)
            }
        }
    }
}
