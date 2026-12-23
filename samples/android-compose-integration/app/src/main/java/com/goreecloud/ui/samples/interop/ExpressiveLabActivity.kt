package com.goreecloud.ui.samples.interop

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.SystemBarStyle
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.core.view.WindowCompat
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.Alignment
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.toArgb
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.text.input.TextFieldValue
import androidx.compose.ui.text.style.TextDirection
import androidx.compose.ui.unit.dp
import com.goreecloud.ui.material3.*

private val LabNavigationBacking = Color(0xFF202124)

/** Synthetic local QA only. No service, account or persistent data. */
class ExpressiveLabActivity : ComponentActivity() {
    private var requestedDarkAppearance = false

    private fun applySystemIconAppearance() {
        WindowCompat.getInsetsController(window, window.decorView).apply {
            isAppearanceLightStatusBars = !requestedDarkAppearance
            isAppearanceLightNavigationBars = false
        }
    }

    override fun onWindowFocusChanged(hasFocus: Boolean) {
        super.onWindowFocusChanged(hasFocus)
        if (hasFocus) applySystemIconAppearance()
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
        setContent {
            ExpressiveLab(onAppearanceChanged = { dark, canvas ->
                requestedDarkAppearance = dark
                val style = if (dark) SystemBarStyle.dark(canvas)
                    else SystemBarStyle.light(canvas, android.graphics.Color.BLACK)
                enableEdgeToEdge(statusBarStyle = style, navigationBarStyle = SystemBarStyle.dark(LabNavigationBacking.toArgb()))
                window.setBackgroundDrawable(android.graphics.drawable.ColorDrawable(canvas))
                applySystemIconAppearance()
            }, onClose = { finish() })
        }
    }
}

@Composable
private fun ExpressiveLab(onAppearanceChanged: (Boolean, Int) -> Unit, onClose: () -> Unit) {
    var dark by remember { mutableStateOf(false) }
    var reduced by remember { mutableStateOf(false) }
    var accent by remember { mutableStateOf(GoreeAccent.Lagoon) }
    var customAccent by remember { mutableStateOf<Color?>(null) }
    var colorDraft by remember { mutableStateOf(TextFieldValue("")) }
    var colorEditorOpen by remember { mutableStateOf(false) }
    var section by remember { mutableStateOf("controls") }
    var selected by remember { mutableStateOf("day") }
    var level by remember { mutableFloatStateOf(0.5f) }
    var notifications by remember { mutableStateOf(false) }
    var count by remember { mutableIntStateOf(0) }
    var query by remember { mutableStateOf(TextFieldValue("")) }
    var draft by remember { mutableStateOf(TextFieldValue("")) }
    var receipt by remember { mutableStateOf("No local action yet") }
    var menuOpen by remember { mutableStateOf(false) }
    var sheetOpen by remember { mutableStateOf(false) }
    var commandQuery by remember { mutableStateOf("") }
    var menuReceipt by remember { mutableStateOf("No menu action yet") }
    var forceBottom by remember { mutableStateOf(false) }
    var settingsExpanded by remember { mutableStateOf(false) }
    var mirrorLayout by remember { mutableStateOf(false) }
    val actions = listOf(
        GoreeMenuAction("inspect", "Inspect sample", "View local details"),
        GoreeMenuAction("reset", "Reset sample", "Clear the local action receipt"),
        GoreeMenuAction("unavailable", "Unavailable action", enabled = false)
    )
    val onLocalAction: (String) -> Unit = { id ->
        when (id) {
            "inspect" -> menuReceipt = "Local details inspected"
            "reset" -> menuReceipt = "No menu action yet"
        }
    }
    val labContent: @Composable () -> Unit = {
        val canvas = MaterialTheme.colorScheme.background.toArgb()
        LaunchedEffect(dark, canvas) { onAppearanceChanged(dark, canvas) }
        CompositionLocalProvider(LocalLayoutDirection provides
            if (mirrorLayout) LayoutDirection.Rtl else LayoutDirection.Ltr) {
        Box(Modifier.fillMaxSize()) {
        if (colorEditorOpen) {
            val parsed = labParseHex(colorDraft.text)
            GoreeExpressiveBottomSheet("Custom color", "Close color editor", { colorEditorOpen = false }) {
                GoreeExpressiveTextInput(colorDraft, { colorDraft = it }, "Six-digit RGB color",
                    supportingText = "Any hue; optional # prefix",
                    errorText = if (colorDraft.text.isNotBlank() && parsed == null) "Enter six hexadecimal digits" else null)
                GoreeExpressiveButton("Apply custom color", {
                    if (parsed != null) { customAccent = parsed; colorEditorOpen = false }
                }, enabled = parsed != null && colorDraft.composition == null)
            }
        }
        GoreeAdaptiveNavigation(
            destinations = listOf(
                GoreeDestination("controls", "Controls") { LabGlyph("controls") },
                GoreeDestination("text", "Text") { LabGlyph("text") },
                GoreeDestination("menus", "Menus") { LabGlyph("menus") },
                GoreeDestination("glyphs", "Glyphs") {
                    Icon(painterResource(R.drawable.gc_keyline_rounded_stroke_gallery_image), contentDescription = null)
                }
            ),
            selectedId = section,
            onDestinationSelected = { section = it },
            preferBottom = forceBottom
        ) {
            val configuration: @Composable () -> Unit = {
                Text("Lab configuration", style = MaterialTheme.typography.titleMedium)
                GoreeExpressiveSwitch("Dark appearance", dark, { dark = it })
                GoreeExpressiveSwitch("Reduce motion", reduced, { reduced = it })
                Text(customAccent?.let { "Selected color: " + labHex(it) } ?: "Legacy example: ${accent.name}",
                    style = MaterialTheme.typography.titleMedium)
                if (customAccent != null) {
                    Text("Action color: " + labHex(MaterialTheme.colorScheme.primary),
                        style = MaterialTheme.typography.labelMedium)
                }
                GoreeExpressiveButton("Choose custom color", {
                    colorDraft = TextFieldValue("")
                    colorEditorOpen = true
                }, variant = GoreeButtonVariant.Tonal)
                if (customAccent == null) {
                    GoreeExpressiveButton("Next legacy example", { accent = GoreeAccent.entries[(accent.ordinal + 1) % GoreeAccent.entries.size] },
                        variant = GoreeButtonVariant.Quiet)
                } else {
                    GoreeExpressiveButton("Restore legacy example", { customAccent = null }, variant = GoreeButtonVariant.Quiet)
                }
                GoreeExpressiveSwitch("Prefer bottom navigation", forceBottom, { forceBottom = it })
                GoreeExpressiveSwitch("Mirror layout (RTL)", mirrorLayout, { mirrorLayout = it })
            }
            val workspace: @Composable () -> Unit = {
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
                    GoreeExpressiveSlider("Intensity", level, { level = it }, steps = 3)
                    Text("Intensity: ${(level * 100).toInt()}%")
                    Surface(shape = goreeAnimatedShape(notifications), color = MaterialTheme.colorScheme.primaryContainer) {
                        Text("Shape state: ${if (notifications) "emphasized" else "resting"}", Modifier.padding(16.dp))
                    }
                    Text("Unfinished features", style = MaterialTheme.typography.titleMedium)
                    GoreeCloudUnavailableAction(GoreeUnavailableFeature(
                        GoreeUnavailableState.InDevelopment, "Backup automation", "In development",
                        "Backup automation is in development."
                    ))
                    GoreeCloudUnavailableAction(GoreeUnavailableFeature(
                        GoreeUnavailableState.InDevelopment, "النسخ الاحتياطي", "قيد التطوير",
                        "النسخ الاحتياطي قيد التطوير.", TextDirection.Rtl
                    ))
                } else if (section == "text") {
                    Text("Text controls", style = MaterialTheme.typography.titleLarge)
                    GoreeExpressiveSearch(query, { query = it }, { receipt = "Local search: $it" }, "Search sample", "Search", "Clear")
                    GoreeExpressiveComposer(draft, { draft = it }, { receipt = "Local draft submitted: ${it.codePointCount(0, it.length)}"; draft = TextFieldValue("") },
                        "Synthetic draft", "Submit locally", maxCodePoints = 120,
                        limitMessage = { n, max -> "$n / $max" })
                    GoreeExpressiveTextInput(draft, { draft = it }, "Shared synthetic draft",
                        supportingText = "Edits the same local draft")
                    Text(receipt, style = MaterialTheme.typography.bodyMedium)
                } else if (section == "glyphs") {
                    Text("Keyline glyphs", style = MaterialTheme.typography.titleLarge)
                    LabKeylineGlyphs()
                } else {
                    Text("Menus and settings", style = MaterialTheme.typography.titleLarge)
                    Box {
                        GoreeExpressiveButton("Open local actions", { menuOpen = true })
                        GoreeExpressiveMenu(menuOpen, listOf(
                            GoreeMenuAction("inspect", "Inspect from menu"),
                            GoreeMenuAction("reset", "Reset from menu"),
                            GoreeMenuAction("unavailable", "Unavailable menu action", enabled = false)
                        ), { menuOpen = false }, onLocalAction)
                    }
                    GoreeSettingsAction("Open sample sheet", { sheetOpen = true },
                        description = "Inspect a local modal surface")
                    if (sheetOpen) {
                        GoreeExpressiveBottomSheet("Sample details", "Close", { sheetOpen = false }) {
                            Text("Only synthetic data is displayed.")
                            GoreeExpressiveButton("Confirm local review", {
                                menuReceipt = "Local review confirmed"
                                sheetOpen = false
                            })
                        }
                    }
                    GoreeSettingsAction("Unavailable setting", {}, enabled = false)
                    HorizontalDivider()
                    GoreeCommandPalette(commandQuery, { commandQuery = it }, actions, onLocalAction,
                        "Find a local command", "No matching commands")
                    Text(menuReceipt, style = MaterialTheme.typography.bodyMedium)
                }
            }
            BoxWithConstraints(Modifier.fillMaxSize()) {
                val wide = maxWidth >= 900.dp && LocalDensity.current.fontScale <= 1.3f
                val compactActionsInRow = maxWidth >= 360.dp && LocalDensity.current.fontScale <= 1.3f
                if (wide) {
                    Column(Modifier.fillMaxSize().padding(24.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
                        Row(Modifier.fillMaxWidth(), verticalAlignment = androidx.compose.ui.Alignment.CenterVertically) {
                            Column(Modifier.weight(1f)) {
                                Text("GoreeCloud Android Lab", style = MaterialTheme.typography.headlineMedium)
                                Text("Synthetic controls · No live data", style = MaterialTheme.typography.bodyMedium)
                                Text(if (dark) "Dark appearance active" else "Light appearance active", style = MaterialTheme.typography.labelMedium)
                            }
                            GoreeExpressiveButton("Return to integration", onClose, variant = GoreeButtonVariant.Quiet)
                        }
                        HorizontalDivider()
                        Row(Modifier.weight(1f).fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(24.dp)) {
                            Column(Modifier.weight(1f).fillMaxHeight().verticalScroll(key(section) { rememberScrollState() }), verticalArrangement = Arrangement.spacedBy(12.dp)) {
                                workspace()
                            }
                            VerticalDivider()
                            Column(Modifier.width(260.dp).fillMaxHeight().verticalScroll(rememberScrollState()), verticalArrangement = Arrangement.spacedBy(12.dp)) {
                                configuration()
                            }
                        }
                    }
                } else {
                    Column(Modifier.fillMaxSize().verticalScroll(key(section) { rememberScrollState() }).padding(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                        Column(verticalArrangement = Arrangement.spacedBy(2.dp)) {
                            Text("GoreeCloud Android Lab", style = MaterialTheme.typography.headlineSmall)
                            Text("Synthetic controls · No live data", style = MaterialTheme.typography.bodyMedium)
                            Text(if (dark) "Dark appearance active" else "Light appearance active", style = MaterialTheme.typography.labelMedium)
                        }
                        val configLabel = if (settingsExpanded) "Hide lab configuration" else "Show lab configuration"
                        if (compactActionsInRow) {
                            Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(4.dp)) {
                                GoreeExpressiveButton("Return to integration", onClose, Modifier.weight(1f), variant = GoreeButtonVariant.Quiet)
                                GoreeExpressiveButton(configLabel, { settingsExpanded = !settingsExpanded },
                                    Modifier.weight(1f), variant = GoreeButtonVariant.Quiet)
                            }
                        } else {
                            GoreeExpressiveButton("Return to integration", onClose, variant = GoreeButtonVariant.Quiet)
                            GoreeExpressiveButton(configLabel, { settingsExpanded = !settingsExpanded }, variant = GoreeButtonVariant.Quiet)
                        }
                        if (settingsExpanded) configuration()
                        HorizontalDivider()
                        workspace()
                    }
                }
            }
        }
            // The OS may retain white navigation glyphs even after an appearance request.
            // Paint only the actual navigation insets, not the workspace or IME region.
            Box(Modifier.align(Alignment.BottomCenter).fillMaxWidth()
                .windowInsetsBottomHeight(WindowInsets.navigationBars).background(LabNavigationBacking))
            Box(Modifier.align(Alignment.CenterStart).fillMaxHeight()
                .windowInsetsStartWidth(WindowInsets.navigationBars).background(LabNavigationBacking))
            Box(Modifier.align(Alignment.CenterEnd).fillMaxHeight()
                .windowInsetsEndWidth(WindowInsets.navigationBars).background(LabNavigationBacking))
        }
        }
    }
    val chosen = customAccent
    if (chosen == null) {
        GoreeCloudExpressiveTheme(darkTheme = dark, accent = accent, reduceMotion = reduced, content = labContent)
    } else {
        GoreeCloudExpressiveTheme(customAccent = chosen, darkTheme = dark, reduceMotion = reduced, content = labContent)
    }
}

private fun labParseHex(value: String): Color? {
    val digits = value.trim().removePrefix("#")
    if (!Regex("[0-9a-fA-F]{6}").matches(digits)) return null
    return Color(0xff000000L or digits.toLong(16))
}

private fun labHex(color: Color): String =
    "#" + (color.toArgb() and 0xffffff).toString(16).padStart(6, '0').uppercase()

/** Generated Keyline vectors drawn by Android itself. Labels carry the meaning. */
@OptIn(ExperimentalLayoutApi::class)
@Composable
private fun LabKeylineGlyphs() {
    val groups = listOf(
        "Rounded" to listOf(
            "Stroke" to R.drawable.gc_keyline_rounded_stroke_credit_card,
            "Two-tone" to R.drawable.gc_keyline_rounded_two_tone_credit_card,
            "Duotone" to R.drawable.gc_keyline_rounded_duotone_credit_card,
            "Fill" to R.drawable.gc_keyline_rounded_fill_credit_card),
        "Sharp" to listOf(
            "Stroke" to R.drawable.gc_keyline_sharp_stroke_credit_card,
            "Two-tone" to R.drawable.gc_keyline_sharp_two_tone_credit_card,
            "Duotone" to R.drawable.gc_keyline_sharp_duotone_credit_card,
            "Fill" to R.drawable.gc_keyline_sharp_fill_credit_card),
        "By purpose" to listOf(
            "Albums" to R.drawable.gc_keyline_rounded_stroke_gallery_image,
            "Video" to R.drawable.gc_keyline_rounded_stroke_video,
            "AI model" to R.drawable.gc_keyline_rounded_stroke_brain_circuit,
            "Settings" to R.drawable.gc_keyline_rounded_stroke_settings)
    )
    groups.forEachIndexed { index, (title, glyphs) ->
        if (index > 0) HorizontalDivider()
        Text(title, style = MaterialTheme.typography.titleMedium)
        // Wraps instead of shrinking when text is enlarged.
        FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
            glyphs.forEach { (label, resource) ->
                Column(Modifier.widthIn(min = 80.dp), horizontalAlignment = Alignment.CenterHorizontally,
                    verticalArrangement = Arrangement.spacedBy(4.dp)) {
                    Icon(painterResource(resource), contentDescription = null, Modifier.size(28.dp))
                    Text(label, style = MaterialTheme.typography.labelMedium)
                }
            }
        }
    }
}

// Decorative, purpose-matched fixture glyphs; the navigation labels provide names.
@Composable
private fun LabGlyph(kind: String) {
    val color = LocalContentColor.current
    Canvas(Modifier.size(24.dp)) {
        val w = size.width
        val h = size.height
        val stroke = 1.7.dp.toPx()
        fun line(x1: Float, y1: Float, x2: Float, y2: Float) {
            drawLine(color, Offset(x1*w, y1*h), Offset(x2*w, y2*h),
                strokeWidth = stroke, cap = StrokeCap.Round)
        }
        when (kind) {
            "controls" -> {
                listOf(0.24f, 0.5f, 0.76f).forEach { x -> line(x, 0.16f, x, 0.84f) }
                listOf(0.24f to 0.36f, 0.5f to 0.65f, 0.76f to 0.44f).forEach { (x,y) ->
                    line(x-0.13f,y,x+0.13f,y)
                }
            }
            "text" -> {
                line(0.18f,0.24f,0.82f,0.24f)
                line(0.5f,0.24f,0.5f,0.8f)
                line(0.34f,0.8f,0.66f,0.8f)
            }
            else -> {
                listOf(0.25f,0.5f,0.75f).forEach { y ->
                    drawCircle(color, radius = stroke/2, center = Offset(w*0.17f,h*y))
                    line(0.32f,y,0.84f,y)
                }
            }
        }
    }
}
