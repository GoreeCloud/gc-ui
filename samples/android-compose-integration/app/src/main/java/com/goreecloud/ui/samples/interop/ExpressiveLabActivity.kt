package com.goreecloud.ui.samples.interop

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.input.TextFieldValue
import androidx.compose.ui.unit.dp
import com.goreecloud.ui.material3.*

/** Synthetic local QA only. No service, account or persistent data. */
class ExpressiveLabActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
        setContent { ExpressiveLab { finish() } }
    }
}

@Composable
private fun ExpressiveLab(onClose: () -> Unit) {
    var dark by remember { mutableStateOf(false) }
    var reduced by remember { mutableStateOf(false) }
    var accent by remember { mutableStateOf(GoreeAccent.Lagoon) }
    var section by remember { mutableStateOf("controls") }
    var selected by remember { mutableStateOf("day") }
    var level by remember { mutableFloatStateOf(0.5f) }
    var notifications by remember { mutableStateOf(false) }
    var count by remember { mutableIntStateOf(0) }
    var query by remember { mutableStateOf(TextFieldValue("")) }
    var draft by remember { mutableStateOf(TextFieldValue("")) }
    var receipt by remember { mutableStateOf("No local action yet") }
    GoreeCloudExpressiveTheme(darkTheme = dark, accent = accent, reduceMotion = reduced) {
        Surface(Modifier.fillMaxSize(), color = MaterialTheme.colorScheme.background) {
            Column(
                Modifier.safeDrawingPadding().imePadding().verticalScroll(rememberScrollState()).padding(20.dp),
                verticalArrangement = Arrangement.spacedBy(12.dp)
            ) {
                Text("GoreeCloud Android Lab", style = MaterialTheme.typography.headlineMedium)
                Text("Synthetic controls · No live data", style = MaterialTheme.typography.bodyMedium)
                GoreeExpressiveButton("Return to integration", onClose, variant = GoreeButtonVariant.Quiet)
                HorizontalDivider()
                GoreeExpressiveSwitch("Dark appearance", dark, { dark = it })
                GoreeExpressiveSwitch("Reduce motion", reduced, { reduced = it })
                Text("Accent: ${accent.name}", style = MaterialTheme.typography.titleMedium)
                GoreeExpressiveButton("Next accent", { accent = GoreeAccent.entries[(accent.ordinal + 1) % GoreeAccent.entries.size] }, variant = GoreeButtonVariant.Tonal)
                GoreeExpressiveSegments(
                    listOf(GoreeSegment("controls", "Controls"), GoreeSegment("text", "Text")),
                    section, { section = it }, Modifier.fillMaxWidth()
                )
                HorizontalDivider()
                if (section == "controls") {
                    Text("Action controls", style = MaterialTheme.typography.titleLarge)
                    GoreeExpressiveButton("Count local action", { count++ })
                    Text("Local actions: $count")
                    GoreeExpressiveButton("Reset local count", { count = 0 }, variant = GoreeButtonVariant.Outline)
                    GoreeExpressiveButton("Unavailable action", {}, enabled = false)
                    GoreeExpressiveSegments(
                        listOf(GoreeSegment("day", "Day"), GoreeSegment("week", "Week"), GoreeSegment("month", "Month")),
                        selected, { selected = it }, Modifier.fillMaxWidth()
                    )
                    GoreeExpressiveSwitch("Local notifications", notifications, { notifications = it })
                    GoreeExpressiveSlider("Intensity", level, { level = it }, steps = 4)
                    Text("Intensity: ${(level * 100).toInt()}%")
                    Surface(shape = goreeAnimatedShape(notifications), color = MaterialTheme.colorScheme.primaryContainer) {
                        Text("Shape state: ${if (notifications) "emphasized" else "resting"}", Modifier.padding(16.dp))
                    }
                } else {
                    Text("Text controls", style = MaterialTheme.typography.titleLarge)
                    GoreeExpressiveSearch(query, { query = it }, { receipt = "Local search: $it" }, "Search sample", "Search", "Clear")
                    GoreeExpressiveComposer(draft, { draft = it }, { receipt = "Local draft submitted: ${it.codePointCount(0, it.length)}"; draft = TextFieldValue("") },
                        "Synthetic draft", "Submit locally", maxCodePoints = 120,
                        limitMessage = { n, max -> "$n / $max" })
                    Text(receipt, style = MaterialTheme.typography.bodyMedium)
                }
            }
        }
    }
}
