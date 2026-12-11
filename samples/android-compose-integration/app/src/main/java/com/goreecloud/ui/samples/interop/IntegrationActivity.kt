package com.goreecloud.ui.samples.interop

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.enableEdgeToEdge
import androidx.activity.compose.setContent
import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.safeDrawingPadding
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import com.goreecloud.ui.material3.GoreeAccent as AndroidAccent
import com.goreecloud.ui.material3.GoreeCloudExpressiveTheme
import com.goreecloud.ui.multiplatform.GoreeAccent as SharedAccent
import com.goreecloud.ui.multiplatform.GoreeCloudAction
import com.goreecloud.ui.multiplatform.GoreeCloudPanel
import com.goreecloud.ui.multiplatform.GoreeCloudTokens

/** Source-linkage fixture only: no account, networking, storage or invented sync. */
class IntegrationActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
        setContent { IntegrationScreen() }
    }
}

@Composable
private fun IntegrationScreen() {
    val dark = isSystemInDarkTheme()
    val sharedColors = GoreeCloudTokens.colors(SharedAccent.Lagoon, dark)
    var tapCount by remember { mutableIntStateOf(0) }

    // Android M3 Expressive is the OUTER theme. Shared components inherit it,
    // and must not introduce a conflicting nested MaterialTheme.
    GoreeCloudExpressiveTheme(accent = AndroidAccent.Lagoon, darkTheme = dark) {
        Surface(
            modifier = Modifier.fillMaxSize(),
            color = MaterialTheme.colorScheme.background
        ) {
            Column(
                modifier = Modifier.safeDrawingPadding().verticalScroll(rememberScrollState()).padding(24.dp),
                verticalArrangement = Arrangement.spacedBy(8.dp)
            ) {
                Text(
                    text = "GoreeCloud UI integration",
                    style = MaterialTheme.typography.headlineSmall,
                    color = MaterialTheme.colorScheme.onBackground
                )
                GoreeCloudPanel(modifier = Modifier.fillMaxWidth()) {
                    Column(modifier = Modifier.padding(20.dp)) {
                        Text(
                            text = "Android Expressive + shared Kotlin UI",
                            color = sharedColors.text
                        )
                        Text(text = "Local button taps: $tapCount")
                        GoreeCloudAction(
                            label = "Count a tap",
                            onClick = { tapCount++ }
                        )
                    }
                }
                KeylineResourcePreview()
                Text(
                    text = "Development-only fixture. No live data or services.",
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.onBackground
                )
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
