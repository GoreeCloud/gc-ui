package com.goreecloud.ui.samples.interop

import android.os.Bundle
import android.content.Intent
import androidx.activity.ComponentActivity
import androidx.activity.enableEdgeToEdge
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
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
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.Density
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.text.style.TextDirection
import com.goreecloud.ui.material3.GoreeAccent as AndroidAccent
import com.goreecloud.ui.material3.GoreeCloudExpressiveTheme
import com.goreecloud.ui.material3.GoreeCloudUnavailableAction
import com.goreecloud.ui.material3.GoreeUnavailableFeature
import com.goreecloud.ui.material3.GoreeUnavailableState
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
        setContent { IntegrationScreen { startActivity(Intent(this, ExpressiveLabActivity::class.java)) } }
    }
}

@Composable
private fun IntegrationScreen(onOpenLab: () -> Unit) {
    val dark = isSystemInDarkTheme()
    val sharedColors = GoreeCloudTokens.colors(SharedAccent.Lagoon, dark)
    var tapCount by remember { mutableIntStateOf(0) }
    val total = 3
    val phase = when (tapCount) {
        0 -> GoreeFeedbackPhase.Queued
        total -> GoreeFeedbackPhase.Complete
        else -> GoreeFeedbackPhase.Working
    }

    // Android M3 Expressive is the OUTER theme. Shared components inherit it,
    // and must not introduce a conflicting nested MaterialTheme.
    GoreeCloudExpressiveTheme(accent = AndroidAccent.Lagoon, darkTheme = dark) {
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
                TextButton(onClick = onOpenLab) { Text("Open Android visual lab") }
            }
        }
    }
}

// Explicit synthetic QA cases. Override composition-local scale/direction only;
// do not modify the device locale, system settings, or any real app data.
@Composable
private fun AvailabilityScreen(fixture: String) {
    val arabic = "-ar" in fixture
    val large = fixture.endsWith("-large")
    val density = LocalDensity.current.density
    val feature = if (arabic) {
        GoreeUnavailableFeature(
            GoreeUnavailableState.InDevelopment,
            "النسخ الاحتياطي", "قيد التطوير", "النسخ الاحتياطي قيد التطوير.",
            TextDirection.Rtl
        )
    } else {
        GoreeUnavailableFeature(
            GoreeUnavailableState.InDevelopment,
            "Backup automation", "In Development", "Backup automation is in development.",
            TextDirection.Ltr
        )
    }
    CompositionLocalProvider(
        LocalDensity provides Density(density, fontScale = if (large) 2f else 1f),
        LocalLayoutDirection provides if (arabic) LayoutDirection.Ltr else LayoutDirection.Rtl
    ) {
        GoreeCloudExpressiveTheme(
            accent = AndroidAccent.Iris, darkTheme = fixture.startsWith("dark-")
        ) {
            Surface(modifier = Modifier.fillMaxSize(), color = MaterialTheme.colorScheme.background) {
                Column(
                    modifier = Modifier.fillMaxSize().safeDrawingPadding().verticalScroll(rememberScrollState()).padding(24.dp),
                    verticalArrangement = Arrangement.spacedBy(16.dp)
                ) {
                    Text("Availability runtime fixture", style = MaterialTheme.typography.titleMedium)
                    GoreeCloudUnavailableAction(feature, modifier = Modifier.fillMaxWidth())
                    Text("Development-only fixture. No live data or services.",
                        style = MaterialTheme.typography.bodySmall)
                }
            }
        }
    }
}

/** Actual Android drawable rendering under the canonical expressive theme. */
@Composable
private fun KeylineResourcePreview() {
    val styles = listOf(
        "Stroke" to R.drawable.gc_keyline_rounded_stroke_credit_card,
        "Two-tone" to R.drawable.gc_keyline_rounded_two_tone_credit_card,
        "Duotone" to R.drawable.gc_keyline_rounded_duotone_credit_card,
        "Fill" to R.drawable.gc_keyline_rounded_fill_credit_card,
        "Stroke" to R.drawable.gc_keyline_sharp_stroke_credit_card,
        "Two-tone" to R.drawable.gc_keyline_sharp_two_tone_credit_card,
        "Duotone" to R.drawable.gc_keyline_sharp_duotone_credit_card,
        "Fill" to R.drawable.gc_keyline_sharp_fill_credit_card
    )
    Text("Keyline native vectors", modifier = Modifier.padding(top = 20.dp),
        style = MaterialTheme.typography.titleMedium)
    styles.chunked(4).forEachIndexed { rowIndex, row ->
        Text(if (rowIndex == 0) "Rounded" else "Sharp",
            modifier = Modifier.padding(top = 12.dp),
            style = MaterialTheme.typography.labelMedium)
        Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(4.dp)) {
            row.forEach { (label, resource) ->
                Column(Modifier.weight(1f).padding(vertical = 8.dp),
                    horizontalAlignment = Alignment.CenterHorizontally) {
                    Icon(painterResource(resource), contentDescription = null,
                        tint = MaterialTheme.colorScheme.onSurface)
                    Text(label, textAlign = TextAlign.Center,
                        style = MaterialTheme.typography.labelSmall)
                }
            }
        }
    }
    val roles = listOf(
        "Albums" to R.drawable.gc_keyline_rounded_stroke_gallery_image,
        "Video" to R.drawable.gc_keyline_rounded_stroke_video,
        "AI model" to R.drawable.gc_keyline_rounded_stroke_brain_circuit,
        "Settings" to R.drawable.gc_keyline_rounded_stroke_settings
    )
    Text("Semantic examples", modifier = Modifier.padding(top = 12.dp),
        style = MaterialTheme.typography.labelMedium)
    Row(Modifier.fillMaxWidth().padding(bottom = 12.dp), horizontalArrangement = Arrangement.spacedBy(4.dp)) {
        roles.forEach { (label, resource) ->
            Column(Modifier.weight(1f).padding(vertical = 8.dp),
                horizontalAlignment = Alignment.CenterHorizontally) {
                Icon(painterResource(resource), contentDescription = null,
                    tint = MaterialTheme.colorScheme.primary)
                Text(label, textAlign = TextAlign.Center,
                    style = MaterialTheme.typography.labelSmall)
            }
        }
    }
}
