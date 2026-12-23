package com.goreecloud.ui.material3

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.sizeIn
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.LocalTextStyle
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.Immutable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.semantics.liveRegion
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextDirection
import androidx.compose.ui.unit.dp

/** Explicitly unfinished actions, never permission or authentication states. */
enum class GoreeUnavailableState { Planned, InDevelopment, Unavailable }

/** Caller-localized, truthful visible text. No executable action is accepted. */
@Immutable
data class GoreeUnavailableFeature(
    val state: GoreeUnavailableState,
    val label: String,
    val status: String,
    val message: String,
    /** Optional direction of localized copy; null preserves the ambient text style. */
    val copyDirection: TextDirection? = null
) {
    init {
        require(label.isNotBlank() && status.isNotBlank() && message.isNotBlank()) {
            "Use meaningful feature, status and feedback labels"
        }
    }
}

/**
 * Focusable native button with persistent local feedback. State or copy changes
 * reset the previous feedback. Repeated activation does not duplicate notices.
 * This component does not enforce backend permissions or execute a feature.
 */
@Composable
fun GoreeCloudUnavailableAction(
    feature: GoreeUnavailableFeature,
    modifier: Modifier = Modifier
) {
    var announced by remember(feature) { mutableStateOf(false) }
    Column(modifier = modifier, verticalArrangement = Arrangement.spacedBy(8.dp)) {
        // Same pill shape and target size as GoreeExpressiveButton. Its label
        // cannot carry a text direction, so the Material button is used here.
        OutlinedButton(
            onClick = { announced = true },
            modifier = Modifier.sizeIn(minWidth = 48.dp, minHeight = 48.dp),
            shape = RoundedCornerShape(50),
            contentPadding = PaddingValues(horizontal = 24.dp, vertical = 12.dp)
        ) {
            Text(
                text = "${feature.label} · ${feature.status}",
                textAlign = TextAlign.Center,
                style = LocalTextStyle.current.let { style ->
                    feature.copyDirection?.let { style.copy(textDirection = it) } ?: style
                }
            )
        }
        if (announced) {
            Text(
                text = feature.message,
                style = LocalTextStyle.current.let { style ->
                    feature.copyDirection?.let { style.copy(textDirection = it) } ?: style
                },
                modifier = Modifier.semantics { liveRegion = LiveRegionMode.Polite }
            )
        }
    }
}
