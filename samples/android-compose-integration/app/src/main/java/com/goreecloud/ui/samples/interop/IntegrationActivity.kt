package com.goreecloud.ui.samples.interop

import android.os.Bundle
import android.content.Intent
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.safeDrawingPadding
import androidx.compose.material3.TextButton
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import com.goreecloud.ui.material3.GoreeAccent as AndroidAccent
import com.goreecloud.ui.material3.GoreeCloudExpressiveTheme
import com.goreecloud.ui.multiplatform.GoreeAccent as SharedAccent
import com.goreecloud.ui.multiplatform.GoreeCloudAction
import com.goreecloud.ui.multiplatform.GoreeCloudTokens
import com.goreecloud.ui.multiplatform.GoreeCloudTaskFeedback
import com.goreecloud.ui.multiplatform.GoreeTaskFeedback
import com.goreecloud.ui.multiplatform.GoreeFeedbackPhase

/** Source-linkage fixture only: no account, networking, storage or invented sync. */
class IntegrationActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
        setContent {
            IntegrationScreen(
                onOpenLab = { startActivity(Intent(this, ExpressiveLabActivity::class.java)) },
                onOpenScreenshots = { startActivity(Intent(this, ScreenshotLabActivity::class.java)) }
            )
        }
    }
}

@Composable
private fun IntegrationScreen(onOpenLab: () -> Unit, onOpenScreenshots: () -> Unit) {
    val dark = isSystemInDarkTheme()
    val sharedColors = GoreeCloudTokens.colors(SharedAccent.Iris, dark)
    var tapCount by remember { mutableIntStateOf(0) }
    val total = 3
    val phase = when (tapCount) {
        0 -> GoreeFeedbackPhase.Queued
        total -> GoreeFeedbackPhase.Complete
        else -> GoreeFeedbackPhase.Working
    }

    // Android M3 Expressive is the OUTER theme. Shared components inherit it,
    // and must not introduce a conflicting nested MaterialTheme.
    GoreeCloudExpressiveTheme(accent = AndroidAccent.Iris, darkTheme = dark) {
        Surface(
            modifier = Modifier.fillMaxSize(),
            color = MaterialTheme.colorScheme.background
        ) {
            Column(
                modifier = Modifier.safeDrawingPadding().verticalScroll(rememberScrollState()).padding(24.dp),
                verticalArrangement = Arrangement.spacedBy(16.dp)
            ) {
                Text(
                    text = "GoreeCloud UI integration",
                    style = MaterialTheme.typography.headlineMedium,
                    color = MaterialTheme.colorScheme.onBackground
                )
                Text(
                    text = "Android Expressive + shared Kotlin UI",
                    style = MaterialTheme.typography.bodyMedium,
                    color = sharedColors.text
                )
                HorizontalDivider(color = MaterialTheme.colorScheme.outlineVariant)
                Column(
                    modifier = Modifier.fillMaxWidth(),
                    verticalArrangement = Arrangement.spacedBy(12.dp)
                ) {
                    GoreeCloudTaskFeedback(
                        state = GoreeTaskFeedback(
                            phase = phase,
                            done = tapCount.toLong(),
                            total = total.toLong(),
                            confirmed = tapCount == total
                        ),
                        label = "Local task feedback",
                        status = when (phase) {
                            GoreeFeedbackPhase.Queued -> "Ready to count"
                            GoreeFeedbackPhase.Complete -> "Three taps confirmed"
                            else -> "Counting taps"
                        },
                        actionLabel = if (tapCount == total) "Reset count" else null,
                        onAction = if (tapCount == total) ({ tapCount = 0 }) else null
                    )
                    Text(
                        text = "Local button taps: $tapCount",
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant
                    )
                    GoreeCloudAction(
                        label = "Count a tap",
                        onClick = { if (tapCount < total) tapCount++ },
                        enabled = tapCount < total
                    )
                }
                HorizontalDivider(color = MaterialTheme.colorScheme.outlineVariant)
                Text(
                    text = "Development-only fixture. No live data or services.",
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.onBackground
                )
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    TextButton(onClick = onOpenLab, modifier = Modifier.weight(1f, fill = false)) { Text("Open Android visual lab") }
                    TextButton(onClick = onOpenScreenshots, modifier = Modifier.weight(1f, fill = false)) { Text("Open screenshot settings") }
                }
            }
        }
    }
}
