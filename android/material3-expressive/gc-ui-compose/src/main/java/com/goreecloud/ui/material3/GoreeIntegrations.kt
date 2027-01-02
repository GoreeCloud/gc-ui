package com.goreecloud.ui.material3

import androidx.activity.compose.BackHandler
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ColumnScope
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.RowScope
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.safeDrawingPadding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.text.input.InputTransformation
import androidx.compose.foundation.text.input.TextFieldLineLimits
import androidx.compose.foundation.text.input.TextFieldState
import androidx.compose.foundation.text.input.TextObfuscationMode
import androidx.compose.foundation.text.input.maxLengthTrim
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedSecureTextField
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateMapOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.PathEffect
import androidx.compose.ui.graphics.PathFillType
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.StrokeJoin
import androidx.compose.ui.graphics.drawscope.DrawScope
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.graphics.vector.PathParser
import androidx.compose.ui.graphics.vector.group
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.liveRegion
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import kotlinx.coroutines.launch

/**
 * The whole Integrations page of an app's settings. Show it full screen when someone opens Integrations there.
 *
 * One line runs from the device to everything the app works with: whole where there is a connection, dotted where there
 * is none. A mark and words say the same. Pass [integrations] anew whenever one of them changes. Opening the page never
 * contacts anyone. [screenshots] keeps the entry of keys and tokens out of screenshots.
 */
@Composable
fun GoreeIntegrations(
    integrations: List<GoreeIntegration>,
    /** The name of the app, as people know it. */
    app: String,
    screenshots: GoreeScreenshots,
    onBack: () -> Unit,
    modifier: Modifier = Modifier,
    text: GoreeIntegrationText = GoreeIntegrationText()
) {
    require(integrations.distinctBy { it.id }.size == integrations.size) { "Every integration needs an id of its own" }
    var opened by rememberSaveable { mutableStateOf<String?>(null) }
    var entering by rememberSaveable { mutableStateOf(false) }
    // What the person found out on this page. It is forgotten with the page, because it may change at any time.
    val checks = remember { mutableStateMapOf<String, GoreeIntegrationCheck>() }
    val close = { opened = null; entering = false }
    Surface(modifier.fillMaxSize(), color = MaterialTheme.colorScheme.background) {
        val one = integrations.find { it.id == opened }
        val connection = one?.connection
        when {
            one == null -> Overview(integrations, app, checks, onBack, text) {
                opened = it.id
                entering = it.state == GoreeIntegrationState.Off && it.connection != null
            }
            entering && connection != null -> {
                val leave = { if (one.state == GoreeIntegrationState.Off) close() else entering = false }
                BackHandler { leave() }
                val page = @Composable { Entry(one, connection, leave, { checks.remove(one.id); close() }, text) }
                if (connection.fields.any { it.secret }) GoreeSecretScreen(screenshots, page) else page()
            }
            else -> {
                BackHandler { close() }
                Details(one, checks[one.id], { checks[one.id] = it }, close, { entering = true }, text)
            }
        }
    }
}

/** A page that fills the screen, scrolls when it must, and keeps [bottom] at the bottom. */
@Composable
private fun Page(back: String, onBack: () -> Unit, bottom: @Composable ColumnScope.() -> Unit, top: @Composable ColumnScope.() -> Unit) {
    BoxWithConstraints(Modifier.fillMaxSize().safeDrawingPadding(), contentAlignment = Alignment.TopCenter) {
        Column(
            Modifier.verticalScroll(rememberScrollState()).widthIn(max = 560.dp).fillMaxWidth()
                .heightIn(min = maxHeight).padding(start = 24.dp, top = 8.dp, end = 24.dp, bottom = 24.dp),
            verticalArrangement = Arrangement.SpaceBetween
        ) {
            Column(Modifier.fillMaxWidth()) {
                IconButton(onBack, Modifier.offset(x = (-12).dp)) { Icon(IntegrationIcons.back, back) }
                Spacer(Modifier.height(4.dp))
                top()
                Spacer(Modifier.height(24.dp))
            }
            Column(Modifier.fillMaxWidth(), content = bottom)
        }
    }
}

@Composable
private fun PageTitle(title: String, detail: String) {
    Text(
        title, Modifier.semantics { heading() }, color = MaterialTheme.colorScheme.onBackground,
        style = MaterialTheme.typography.headlineLarge.copy(fontSize = 30.sp, lineHeight = 36.sp, fontWeight = FontWeight.Bold, letterSpacing = (-0.3).sp)
    )
    Soft(detail, Modifier.padding(top = 6.dp))
}

@Composable
private fun Soft(value: String, modifier: Modifier = Modifier, style: TextStyle = MaterialTheme.typography.bodyLarge) =
    Text(value, modifier, color = MaterialTheme.colorScheme.onSurfaceVariant, style = style.copy(letterSpacing = 0.sp))

@Composable
private fun Overview(
    integrations: List<GoreeIntegration>, app: String, checks: Map<String, GoreeIntegrationCheck>, onBack: () -> Unit,
    text: GoreeIntegrationText, onOpen: (GoreeIntegration) -> Unit
) {
    val (mandatory, optional) = integrations.partition { it.mandatory }
    Page(text.back, onBack, bottom = { if (optional.isNotEmpty()) Soft(text.footer, style = MaterialTheme.typography.bodyMedium) }) {
        PageTitle(text.title, text.detail.replace("%s", app))
        Row(Modifier.padding(top = 22.dp), Arrangement.spacedBy(16.dp), Alignment.CenterVertically) {
            Tile(56.dp, 19.dp, MaterialTheme.colorScheme.primary) { Icon(IntegrationIcons.phone, null, Modifier.size(26.dp), MaterialTheme.colorScheme.onPrimary) }
            Text(text.thisDevice, color = MaterialTheme.colorScheme.onBackground, style = MaterialTheme.typography.titleMedium.copy(fontSize = 17.sp, letterSpacing = 0.sp))
        }
        for ((heading, group, following) in listOf(Triple(text.mandatory, mandatory, optional), Triple(text.optional, optional, emptyList()))) {
            if (group.isEmpty()) continue
            fun whole(one: GoreeIntegration?) = one?.let { it.shown(checks[it.id]) == GoreeIntegrationState.Connected }
            Heading(heading, whole(group.first()) == true)
            group.forEachIndexed { index, one ->
                // The line below a row belongs to whatever comes next, also across the next heading.
                OverviewRow(one, checks[one.id], whole(group.getOrNull(index + 1) ?: following.firstOrNull()), text) { onOpen(one) }
            }
        }
    }
}

/** A piece of the line, in the middle of the 56 dp column of tiles. */
private fun DrawScope.way(from: Float, to: Float, whole: Boolean, line: Color, dots: Color) {
    val x = if (layoutDirection == LayoutDirection.Rtl) size.width - 28.dp.toPx() else 28.dp.toPx()
    if (whole) drawLine(line, Offset(x, from), Offset(x, to), 3.dp.toPx())
    else drawLine(
        dots, Offset(x, from + 5.dp.toPx()), Offset(x, to - 3.dp.toPx()), 4.dp.toPx(), StrokeCap.Round,
        PathEffect.dashPathEffect(floatArrayOf(0.01f, 8.dp.toPx()))
    )
}

@Composable
private fun Heading(title: String, whole: Boolean) {
    val line = MaterialTheme.colorScheme.primary
    val dots = MaterialTheme.colorScheme.outline.copy(alpha = 0.6f)
    Text(
        title,
        Modifier.fillMaxWidth().drawBehind { way(0f, size.height, whole, line, dots) }
            .padding(start = 72.dp, top = 18.dp, bottom = 8.dp).semantics { heading() },
        color = MaterialTheme.colorScheme.primary, style = MaterialTheme.typography.titleSmall.copy(fontSize = 15.sp, fontWeight = FontWeight.Bold)
    )
}

@Composable
private fun OverviewRow(
    one: GoreeIntegration, check: GoreeIntegrationCheck?, nextIsWhole: Boolean?, text: GoreeIntegrationText, onClick: () -> Unit
) {
    val state = one.shown(check)
    val line = MaterialTheme.colorScheme.primary
    val dots = MaterialTheme.colorScheme.outline.copy(alpha = 0.6f)
    Row(
        Modifier.fillMaxWidth().heightIn(min = if (nextIsWhole == null) 56.dp else 84.dp)
            .clickable(role = Role.Button, onClick = onClick)
            .drawBehind { if (nextIsWhole != null) way(52.dp.toPx(), size.height, nextIsWhole, line, dots) },
        Arrangement.spacedBy(16.dp)
    ) {
        Box(Modifier.padding(horizontal = 2.dp)) { Mark(one, state, 52.dp, 17.dp) }
        Column(Modifier.weight(1f).padding(top = 4.dp, bottom = 8.dp)) {
            Text(
                one.name, color = MaterialTheme.colorScheme.onBackground,
                style = MaterialTheme.typography.titleMedium.copy(fontSize = 17.sp, lineHeight = 23.sp, fontWeight = FontWeight.Medium, letterSpacing = 0.sp)
            )
            val status = if (state == GoreeIntegrationState.Attention && check != null) text.attention.replace("%s", check.title) else one.status
            Text(
                status, color = stateColor(state),
                style = MaterialTheme.typography.bodyMedium.copy(
                    letterSpacing = 0.sp, fontWeight = if (state.isMarked) FontWeight.Medium else FontWeight.Normal
                )
            )
        }
        Icon(IntegrationIcons.next, null, Modifier.padding(top = 16.dp).size(20.dp), MaterialTheme.colorScheme.onSurfaceVariant)
    }
}

private val GoreeIntegrationState.isMarked get() = this == GoreeIntegrationState.Connected || this == GoreeIntegrationState.Attention

@Composable
private fun stateColor(state: GoreeIntegrationState) = when (state) {
    GoreeIntegrationState.Connected -> GoreeCloudTheme.colors.positive
    GoreeIntegrationState.Attention -> GoreeCloudTheme.colors.warning
    else -> MaterialTheme.colorScheme.onSurfaceVariant
}

@Composable
private fun Tile(size: Dp, corner: Dp, ground: Color, content: @Composable () -> Unit) =
    Box(Modifier.size(size).background(ground, RoundedCornerShape(corner)), contentAlignment = Alignment.Center) { content() }

/** The picture of an integration: an empty dotted place until it is set up, then its own logo with a check or a cross. */
@Composable
private fun Mark(one: GoreeIntegration, state: GoreeIntegrationState, size: Dp, corner: Dp, badge: Boolean = true) {
    val colors = MaterialTheme.colorScheme
    val dots = colors.outline.copy(alpha = 0.6f)
    Box {
        val logo = one.logo
        when {
            state == GoreeIntegrationState.Off -> Box(
                Modifier.size(size).drawBehind {
                    val width = 3.dp.toPx()
                    drawRoundRect(
                        dots, Offset(width / 2, width / 2), Size(this.size.width - width, this.size.height - width), CornerRadius(corner.toPx()),
                        Stroke(width, cap = StrokeCap.Round, pathEffect = PathEffect.dashPathEffect(floatArrayOf(0.01f, 6.dp.toPx())))
                    )
                },
                contentAlignment = Alignment.Center
            ) { Icon(one.icon, null, Modifier.size(size * 0.48f), colors.primary) }
            logo != null -> Image(logo, null, Modifier.size(size))
            else -> Tile(size, corner, colors.primaryContainer) { Icon(one.icon, null, Modifier.size(size * 0.48f), colors.onPrimaryContainer) }
        }
        if (badge && state.isMarked) Box(
            Modifier.align(Alignment.BottomEnd).offset(x = 6.dp, y = 4.dp).size(20.dp).background(colors.background, CircleShape).padding(2.dp)
                .background(stateColor(state), CircleShape),
            contentAlignment = Alignment.Center
        ) { Badge(state, 11.dp) }
    }
}

@Composable
private fun Badge(state: GoreeIntegrationState, size: Dp) {
    val good = state == GoreeIntegrationState.Connected
    Icon(
        if (good) IntegrationIcons.check else IntegrationIcons.cross, null, Modifier.size(size),
        if (good) GoreeCloudTheme.colors.onPositive else GoreeCloudTheme.colors.onWarning
    )
}

/** From this device to one integration. */
@Composable
private fun Route(one: GoreeIntegration, state: GoreeIntegrationState, text: GoreeIntegrationText) {
    val spoken = when (state) {
        GoreeIntegrationState.Connected -> text.routeConnected
        GoreeIntegrationState.Attention -> text.routeBroken
        else -> text.routeOff
    }.replace("%s", one.name)
    val line = MaterialTheme.colorScheme.primary
    val dots = MaterialTheme.colorScheme.outline.copy(alpha = 0.6f)
    @Composable fun RowScope.Piece(whole: Boolean) = Box(Modifier.weight(1f).height(4.dp).drawBehind {
        val middle = size.height / 2
        if (whole) drawLine(line, Offset(0f, middle), Offset(size.width, middle), 3.dp.toPx())
        else drawLine(
            dots, Offset(10.dp.toPx(), middle), Offset(size.width - 10.dp.toPx(), middle), 4.dp.toPx(), StrokeCap.Round,
            PathEffect.dashPathEffect(floatArrayOf(0.01f, 8.dp.toPx()))
        )
    })
    Column(Modifier.fillMaxWidth().padding(top = 26.dp).clearAndSetSemantics { contentDescription = spoken }) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            Tile(64.dp, 21.dp, MaterialTheme.colorScheme.primary) { Icon(IntegrationIcons.phone, null, Modifier.size(28.dp), MaterialTheme.colorScheme.onPrimary) }
            Piece(state.isMarked)
            if (state.isMarked) {
                Box(Modifier.size(34.dp).background(stateColor(state), CircleShape), contentAlignment = Alignment.Center) { Badge(state, 20.dp) }
                Piece(state == GoreeIntegrationState.Connected)
            }
            Mark(one, state, 64.dp, 21.dp, badge = false)
        }
        Row(Modifier.fillMaxWidth().padding(top = 8.dp), Arrangement.spacedBy(16.dp, Alignment.CenterHorizontally)) {
            val strong = MaterialTheme.typography.titleSmall.copy(fontSize = 15.sp, fontWeight = FontWeight.SemiBold)
            Text(text.thisDevice, Modifier.weight(1f), color = MaterialTheme.colorScheme.onBackground, style = strong)
            Text(
                if (state == GoreeIntegrationState.Off) text.nowhereYet else one.place ?: one.name, Modifier.weight(1f),
                color = MaterialTheme.colorScheme.onBackground, style = strong, textAlign = TextAlign.End
            )
        }
    }
}

@Composable
private fun Details(
    one: GoreeIntegration, check: GoreeIntegrationCheck?, onCheck: (GoreeIntegrationCheck) -> Unit, onBack: () -> Unit,
    onEnter: () -> Unit, text: GoreeIntegrationText
) {
    val state = one.shown(check)
    val scope = rememberCoroutineScope()
    var busy by remember { mutableStateOf(false) }
    var failed by remember { mutableStateOf(false) }
    var ending by remember { mutableStateOf(false) }
    fun run(action: suspend () -> Unit) {
        busy = true
        failed = false
        scope.launch { try { action() } finally { busy = false } }
    }
    val wrong = state == GoreeIntegrationState.Attention && check?.good == false
    val tests = one.tests
    val use = one.use.takeIf { state == GoreeIntegrationState.Saved }
    Page(text.back, onBack, bottom = {
        if (use != null) WideButton(text.use, GoreeButtonVariant.Primary, !busy) { run { failed = !use() } }
        if (one.connection != null) WideButton(
            text.change, if (wrong) GoreeButtonVariant.Primary else GoreeButtonVariant.Quiet, !busy, onEnter
        )
        Row(Modifier.fillMaxWidth().padding(top = 10.dp), Arrangement.spacedBy(12.dp)) {
            if (one.canDisconnect) GoreeExpressiveButton(
                text.disconnect, { ending = true }, Modifier.weight(1f).heightIn(min = 52.dp), GoreeButtonVariant.Quiet, !busy
            )
            one.action?.let { GoreeExpressiveButton(it.label, it.onClick, Modifier.weight(1f).heightIn(min = 52.dp), GoreeButtonVariant.Quiet, !busy) }
            if (tests != null) GoreeExpressiveButton(
                if (wrong) text.testAgain else text.test, { run { onCheck(tests()) } }, Modifier.weight(1f).heightIn(min = 52.dp),
                GoreeButtonVariant.Tonal, busyLabel = text.testing.takeIf { busy }
            )
        }
    }) {
        PageTitle(if (wrong) check.title else one.name, if (wrong) check.message else one.about)
        Route(one, state, text)
        if (check?.good == true) Notice(check.message, good = true)
        if (failed) Notice(text.notSaved, good = false)
        Column(Modifier.padding(top = 14.dp)) {
            one.facts.forEachIndexed { index, fact ->
                if (index > 0) HorizontalDivider(color = MaterialTheme.colorScheme.outlineVariant)
                Column(Modifier.fillMaxWidth().padding(vertical = 13.dp).semantics(mergeDescendants = true) {}) {
                    Soft(fact.label, style = MaterialTheme.typography.bodyMedium)
                    Text(
                        fact.value, color = MaterialTheme.colorScheme.onBackground,
                        style = MaterialTheme.typography.bodyLarge.copy(fontWeight = FontWeight.Medium, letterSpacing = 0.sp)
                    )
                }
            }
        }
    }
    val connection = one.connection
    if (ending && connection != null) GoreeExpressiveBottomSheet(text.disconnectTitle.replace("%s", one.name), text.keep, { ending = false }) {
        Soft(text.disconnectDetail)
        Soft(text.disconnectElsewhere, Modifier.padding(top = 10.dp, bottom = 20.dp))
        WideButton(text.disconnect, GoreeButtonVariant.Destructive, !busy) {
            ending = false
            run { if (connection.remove()) onBack() else failed = true }
        }
        Spacer(Modifier.height(12.dp))
    }
}

@Composable
private fun WideButton(label: String, variant: GoreeButtonVariant, enabled: Boolean, onClick: () -> Unit) =
    GoreeExpressiveButton(label, onClick, Modifier.fillMaxWidth().heightIn(min = 52.dp), variant, enabled)

@Composable
private fun Notice(message: String, good: Boolean) {
    val color = if (good) GoreeCloudTheme.colors.positive else GoreeCloudTheme.colors.negative
    Row(
        Modifier.padding(top = 16.dp).semantics(mergeDescendants = true) { liveRegion = LiveRegionMode.Polite },
        Arrangement.spacedBy(10.dp)
    ) {
        Icon(if (good) IntegrationIcons.good else IntegrationIcons.problem, null, Modifier.size(22.dp), color)
        Text(message, Modifier.weight(1f), color = color, style = MaterialTheme.typography.bodyLarge.copy(letterSpacing = 0.sp))
    }
}

@Composable
private fun Entry(
    one: GoreeIntegration, connection: GoreeIntegrationConnection, onBack: () -> Unit, onDone: () -> Unit, text: GoreeIntegrationText
) {
    val scope = rememberCoroutineScope()
    val fields = remember(one.id) { connection.fields }
    // A secret is not kept across a restart of the screen, because Android would write it to storage without encryption.
    val typed = fields.associate { field ->
        field.id to if (field.secret) remember(one.id, field.id) { TextFieldState() }
            else rememberSaveable(one.id, field.id, saver = TextFieldState.Saver) { TextFieldState(field.saved) }
    }
    val values = typed.mapValues { it.value.text.toString() }
    var check by remember { mutableStateOf<GoreeIntegrationCheck?>(null) }
    var busy by remember { mutableStateOf(false) }
    var failed by remember { mutableStateOf(false) }
    LaunchedEffect(values) { check = null; failed = false } // A result is only about what was tested.
    fun run(action: suspend () -> Unit) {
        busy = true
        failed = false
        scope.launch { try { action() } finally { busy = false } }
    }
    suspend fun save() { if (connection.save(values)) onDone() else failed = true }
    val found = check
    Page(text.back, onBack, bottom = {
        one.privacy?.let { Soft(it, Modifier.padding(bottom = 16.dp), MaterialTheme.typography.bodyMedium) }
        if (found?.maySave == true && !found.good) WideButton(text.saveUntested, GoreeButtonVariant.Quiet, !busy) { run { save() } }
        GoreeExpressiveButton(
            if (found == null) text.testAndConnect else text.testAgain,
            {
                run {
                    val result = connection.test(values)
                    if (result.good) save() else check = result
                }
            },
            Modifier.fillMaxWidth().heightIn(min = 52.dp), enabled = values.values.all { it.isNotBlank() },
            busyLabel = text.testing.takeIf { busy }
        )
    }) {
        PageTitle(one.name, one.about)
        Route(one, one.state, text)
        for (field in fields) Input(field, typed.getValue(field.id), !busy, found?.let { !it.maySave } == true, text)
        if (found != null) Notice(found.message, found.good)
        if (failed) Notice(text.notSaved, good = false)
    }
}

@Composable
private fun Input(field: GoreeIntegrationField, state: TextFieldState, enabled: Boolean, wrong: Boolean, text: GoreeIntegrationText) {
    // The field itself carries the label for TalkBack, so it is not read twice.
    Text(
        field.label, Modifier.padding(top = 20.dp, bottom = 8.dp).clearAndSetSemantics {},
        color = MaterialTheme.colorScheme.onBackground, style = MaterialTheme.typography.titleSmall.copy(fontSize = 15.sp, fontWeight = FontWeight.SemiBold)
    )
    val modifier = Modifier.fillMaxWidth().heightIn(min = 56.dp).semantics { contentDescription = field.label }
    val shape = RoundedCornerShape(16.dp)
    val hint: (@Composable () -> Unit)? = field.example.takeIf { it.isNotEmpty() }?.let { { Text(it) } }
    if (field.secret) {
        var shown by remember { mutableStateOf(false) }
        OutlinedSecureTextField(
            state, modifier, enabled = enabled, isError = wrong, shape = shape, placeholder = hint,
            inputTransformation = InputTransformation.maxLengthTrim(2048),
            textObfuscationMode = if (shown) TextObfuscationMode.Visible else TextObfuscationMode.RevealLastTyped,
            trailingIcon = {
                IconButton({ shown = !shown }) {
                    Icon(
                        if (shown) IntegrationIcons.hide else IntegrationIcons.show,
                        (if (shown) text.hide else text.show).replace("%s", field.label), tint = MaterialTheme.colorScheme.primary
                    )
                }
            }
        )
    } else OutlinedTextField(
        state, modifier, enabled = enabled, isError = wrong, shape = shape, placeholder = hint,
        inputTransformation = InputTransformation.maxLengthTrim(2048), lineLimits = TextFieldLineLimits.SingleLine,
        keyboardOptions = KeyboardOptions(autoCorrectEnabled = false, keyboardType = KeyboardType.Uri)
    )
    field.help?.let { Soft(it, Modifier.padding(top = 6.dp), MaterialTheme.typography.bodyMedium) }
}

/** Simple line icons, drawn for this page on a 24-unit grid, and the official icons of two GoreeCloud products. */
internal object IntegrationIcons {
    val back = line("M19 12H5M11 6L5 12L11 18", 2f, mirror = true)
    val next = line("M9 5L16 12L9 19", 2f, mirror = true)
    val check = line("M4 12.5L9.5 18L20 6.5", 3.6f)
    val cross = line("M6 6L18 18M18 6L6 18", 3.6f)
    val phone = line("M9.5 2.5H14.5A2.5 2.5 0 0 1 17 5V19A2.5 2.5 0 0 1 14.5 21.5H9.5A2.5 2.5 0 0 1 7 19V5A2.5 2.5 0 0 1 9.5 2.5ZM11 18.5H13")
    val sparkles = line("M11 4L12.7 8.8L17.5 10.5L12.7 12.2L11 17L9.3 12.2L4.5 10.5L9.3 8.8ZM18 15.5L18.8 17.7L21 18.5L18.8 19.3L18 21.5L17.2 19.3L15 18.5L17.2 17.7Z")
    val key = line("M12.5 15A4.5 4.5 0 1 1 3.5 15A4.5 4.5 0 1 1 12.5 15ZM11.5 11.5L20 3M16 7L19 10")
    val window = line("M6 4H18A3 3 0 0 1 21 7V17A3 3 0 0 1 18 20H6A3 3 0 0 1 3 17V7A3 3 0 0 1 6 4ZM3 9.5H21M7 13.5H12M7 16.5H10")
    val show = line("M2.5 12C4.5 7.8 8 5.5 12 5.5S19.5 7.8 21.5 12C19.5 16.2 16 18.5 12 18.5S4.5 16.2 2.5 12ZM15 12A3 3 0 1 1 9 12A3 3 0 1 1 15 12Z")
    val hide = line("M2.5 12C4.5 7.8 8 5.5 12 5.5S19.5 7.8 21.5 12C19.5 16.2 16 18.5 12 18.5S4.5 16.2 2.5 12ZM15 12A3 3 0 1 1 9 12A3 3 0 1 1 15 12ZM4 20L20 4")
    val good = line("M21 12A9 9 0 1 1 3 12A9 9 0 1 1 21 12ZM8 12.5L10.7 15.2L16 9.5", 2f)
    val problem = line("M21 12A9 9 0 1 1 3 12A9 9 0 1 1 21 12ZM12 7.5V13M12 16.5H12.01", 2f)

    /** brand-assets/products/ai/app-icon.svg */
    val goreeCloudAi by lazy {
        ImageVector.Builder(defaultWidth = 64.dp, defaultHeight = 64.dp, viewportWidth = 72f, viewportHeight = 72f).apply {
            group(translationX = -18f, translationY = -18f) {
                shape("M34 18H74A16 16 0 0 1 90 34V74A16 16 0 0 1 74 90H34A16 16 0 0 1 18 74V34A16 16 0 0 1 34 18Z", SolidColor(Color(0xFF172033)))
                stroke("M42,72L31,61Q24,54 31,47L46,32Q54,24 62,32L68,38", Color(0xFF75E8DD), 5.5f)
                stroke("M66,36L77,47Q84,54 77,61L62,76Q54,84 46,76L40,70", Color(0xFFB0C5FF), 5.5f)
                shape("M54,39L58,50L69,54L58,58L54,69L50,58L39,54L50,50Z", SolidColor(Color(0xFFF5FAFF)))
            }
        }.build()
    }

    /** brand-assets/products/gc-ui/app-icon.svg */
    val goreeCloudUi by lazy {
        ImageVector.Builder(defaultWidth = 64.dp, defaultHeight = 64.dp, viewportWidth = 512f, viewportHeight = 512f).apply {
            val field = "M126 8H386A118 118 0 0 1 504 126V386A118 118 0 0 1 386 504H126A118 118 0 0 1 8 386V126A118 118 0 0 1 126 8Z"
            shape(field, slope(18f, 0f, 492f, 512f, 0f to 0xFF16214C, .5f to 0xFF10172F, 1f to 0xFF090F22))
            shape(field, Brush.radialGradient(listOf(Color(0x3D605EE3), Color(0x00605EE3)), Offset(265f, 186f), 282f))
            group(scaleX = .832f, scaleY = .832f, translationX = 43f, translationY = 43f) {
                shape(
                    "M255 80c9 0 18 3 26 8l119 73c20 12 20 38 0 50l-119 73c-16 10-35 10-51 0l-119-73c-20-12-20-38 0-50l119-73c8-5 17-8 25-8Z" +
                        "m0 74-82 48 82 48 82-48-82-48Z",
                    slope(84f, 84f, 382f, 386f, 0f to 0xFFA9AEFF, .36f to 0xFF746DFF, 1f to 0xFF4D43CD)
                )
                shape(
                    "M106 233c0-12 13-20 23-14l109 65c10 6 16 17 16 29v102c0 18-19 29-34 20l-92-56c-14-8-22-23-22-39V233Zm45 56v45l61 38v-46l-61-37Z",
                    slope(94f, 290f, 378f, 120f, 0f to 0xFF526DE9, .52f to 0xFF649BFE, 1f to 0xFFB9DAFF)
                )
                shape(
                    "M406 233c0-12-13-20-23-14l-109 65c-10 6-16 17-16 29v102c0 18 19 29 34 20l92-56c14-8 22-23 22-39V233Zm-45 56-61 37v46l61-38v-45Z",
                    slope(156f, 122f, 414f, 416f, 0f to 0xFF99FFF0, .45f to 0xFF4FE3DD, 1f to 0xFF2789D5)
                )
                stroke("M174 201l81-47 82 47", Color(0xA3F7FAFF), 5f)
                stroke("M155 290l57 35M357 290l-57 35", Color(0x47F7FAFF), 5f)
            }
        }.build()
    }

    private fun slope(x1: Float, y1: Float, x2: Float, y2: Float, vararg stops: Pair<Float, Long>) =
        Brush.linearGradient(*stops.map { it.first to Color(it.second) }.toTypedArray(), start = Offset(x1, y1), end = Offset(x2, y2))

    private fun ImageVector.Builder.shape(path: String, fill: Brush) =
        addPath(PathParser().parsePathString(path).toNodes(), PathFillType.EvenOdd, fill = fill)

    private fun ImageVector.Builder.stroke(path: String, color: Color, width: Float) = addPath(
        PathParser().parsePathString(path).toNodes(), stroke = SolidColor(color), strokeLineWidth = width,
        strokeLineCap = StrokeCap.Round, strokeLineJoin = StrokeJoin.Round
    )

    private fun line(path: String, width: Float = 1.8f, mirror: Boolean = false): ImageVector =
        ImageVector.Builder(defaultWidth = 24.dp, defaultHeight = 24.dp, viewportWidth = 24f, viewportHeight = 24f, autoMirror = mirror)
            .stroke(path, Color.Black, width).build()
}
