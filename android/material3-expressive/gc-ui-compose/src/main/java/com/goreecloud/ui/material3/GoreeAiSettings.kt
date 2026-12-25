package com.goreecloud.ui.material3

import androidx.activity.compose.BackHandler
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ColumnScope
import androidx.compose.foundation.layout.Row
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
import androidx.compose.foundation.selection.selectable
import androidx.compose.foundation.selection.selectableGroup
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.text.input.InputTransformation
import androidx.compose.foundation.text.input.TextFieldState
import androidx.compose.foundation.text.input.maxLengthTrim
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedSecureTextField
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.OutlinedTextFieldDefaults
import androidx.compose.material3.RadioButton
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.TextFieldColors
import androidx.compose.runtime.Composable
import androidx.compose.runtime.Immutable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.PathEffect
import androidx.compose.ui.graphics.Shape
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.StrokeJoin
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.drawscope.scale
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.graphics.vector.PathParser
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
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.em
import androidx.compose.ui.unit.sp
import java.text.NumberFormat
import java.util.Currency
import kotlinx.coroutines.launch

// The founder approved the drawing of this screen on December 24, 2026.

/** Text of the AI settings. Translate all of it together. [device] is what people call this device, such as "tablet". */
@Immutable
data class GoreeAiText(
    val device: String = "phone",
    val back: String = "Back",
    val off: String = "AI is off",
    val offDetail: String = "Connect your own AI to use it in this app. Everything else works without it.",
    val offSavedDetail: String = "Nothing is sent. Your details stay saved, so you can turn it on again below.",
    val noFeatureYet: String = "This app has no AI features yet. You can already connect your own AI for later.",
    val on: String = "AI is on",
    val onServer: String = "This app uses your GoreeCloud AI server.",
    val onOpenRouter: String = "This app uses OpenRouter.",
    val again: String = "Enter your key again",
    val againDetail: String =
        "This $device can no longer open the saved details. That can happen after a restore. AI is off until you connect again.",
    val thisDevice: String = "This $device",
    val nowhere: String = "Nowhere",
    val nowhereYet: String = "Nowhere yet",
    val yourServer: String = "Your server",
    val questionsGoNowhere: String = "Your questions go nowhere",
    val questionsGoToServer: String = "Your questions go from this $device to your server",
    val questionsGoToOpenRouter: String = "Your questions go from this $device to OpenRouter",
    val connect: String = "Connect one of these",
    val use: String = "Use",
    val useNone: String = "Off",
    val useNoneDetail: String = "Send nothing",
    val server: String = "GoreeCloud AI server",
    val serverOffer: String = "Questions stay on a server you run",
    val openRouter: String = "OpenRouter",
    val openRouterOffer: String = "Many AI models. Some cost money",
    val notConnected: String = "Not connected",
    val keySaved: String = "Key saved",
    val changeServer: String = "Change server",
    val changeOpenRouter: String = "Change OpenRouter key",
    val encrypted: String = "Keys are encrypted on this $device and left out of backups.",
    val where: String = "Where your questions go",
    val whereServer: String =
        "What you ask, and anything you attach, goes only to the server at this address. Whoever runs it could read it.",
    val whereOpenRouter: String =
        "What you ask, and anything you attach, goes to OpenRouter and the company that runs the model. Some models cost money.",
    val serverEntry: String = "Enter the address of your server and the access token that it made for this app.",
    val openRouterEntry: String = "Paste a key from your OpenRouter account. Set a spending limit on it there.",
    val address: String = "Server address",
    val addressHint: String = "https://",
    val token: String = "Access token",
    val key: String = "OpenRouter API key",
    val savedToken: String = "A token is saved. Enter a new one to replace it.",
    val savedKey: String = "A key is saved. Enter a new one to replace it.",
    val test: String = "Test connection",
    val testSaved: String = "Test saved details",
    val testing: String = "Testing…",
    val testAgain: String = "Test again",
    val saveServer: String = "Save and use server",
    val saveOpenRouter: String = "Save and use OpenRouter",
    val remove: String = "Remove from this $device",
    val removeServerTitle: String = "Remove your server?",
    val removeOpenRouterTitle: String = "Remove your OpenRouter key?",
    val removeDetail: String = "This $device forgets the details. If this app uses them now, AI turns off.",
    val removeConfirm: String = "Remove",
    val cancel: String = "Cancel",
    val serverWorks: String = "Connected to your server.",
    val keyWorks: String = "This key works. It has no spending limit.",
    /** %s is an amount of money. */
    val keyWorksWithLimit: String = "This key works. %s is left under its limit.",
    val keyWorksEmpty: String = "This key works, but nothing is left under its limit.",
    val tokenRefused: String = "The server refused this token. Check that you copied all of it and that the server still allows this app.",
    val keyRefused: String = "OpenRouter refused this key. Check that you copied all of it and that it is still active.",
    val keyManagesAccount: String = "This key can manage your whole OpenRouter account. Make a normal API key and use that instead.",
    val addressInvalid: String = "This address cannot be used. It must start with https:// and contain no password.",
    val notTrusted: String = "This $device does not trust the server's certificate, so nothing was sent. Fix the certificate on the server.",
    val notGoreeCloudAi: String = "Something answered, but it is not a GoreeCloud AI server that this app understands.",
    val noConnection: String = "No connection. You can save this now and test it later.",
    val tryLater: String = "It could not be tested right now. You can save it and try later.",
    val notSaved: String = "This $device could not save the change. Try again."
)

/**
 * The whole AI page of an app's settings. Show it full screen when someone opens AI there. [onBack] returns to the
 * settings. [screenshots] keeps the entry of keys and tokens out of screenshots.
 *
 * Set [hasAiFeature] to false in an app that does not use AI yet. The page then says so.
 */
@Composable
fun GoreeAiSettings(
    ai: GoreeAi,
    screenshots: GoreeScreenshots,
    onBack: () -> Unit,
    modifier: Modifier = Modifier,
    hasAiFeature: Boolean = true,
    text: GoreeAiText = GoreeAiText()
) {
    var entering by rememberSaveable { mutableStateOf<GoreeAiProvider?>(null) }
    Surface(modifier.fillMaxSize(), color = MaterialTheme.colorScheme.background) {
        when (val provider = entering) {
            null -> Overview(ai, onBack, { entering = it }, hasAiFeature, text)
            else -> {
                BackHandler { entering = null }
                GoreeSecretScreen(screenshots) { Entry(ai, provider, { entering = null }, text) }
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
            Column {
                IconButton(onBack, Modifier.offset(x = (-12).dp)) { Icon(AiIcons.back, back) }
                Spacer(Modifier.height(8.dp))
                top()
                Spacer(Modifier.height(32.dp))
            }
            Column(Modifier.fillMaxWidth(), content = bottom)
        }
    }
}

@Composable
private fun PageTitle(title: String, detail: String) {
    Text(
        title, Modifier.semantics { heading() }, color = MaterialTheme.colorScheme.onBackground,
        style = MaterialTheme.typography.displayMedium.copy(
            fontSize = 44.sp, lineHeight = 48.sp, fontWeight = FontWeight.SemiBold, letterSpacing = (-0.02).em
        )
    )
    Soft(detail, Modifier.padding(top = 10.dp))
}

@Composable
private fun Soft(value: String, modifier: Modifier = Modifier, style: TextStyle = MaterialTheme.typography.bodyLarge) =
    Text(value, modifier, color = MaterialTheme.colorScheme.onSurfaceVariant, style = style.copy(letterSpacing = 0.sp))

@Composable
private fun Overview(
    ai: GoreeAi, onBack: () -> Unit, onEnter: (GoreeAiProvider) -> Unit, hasAiFeature: Boolean, text: GoreeAiText
) {
    val state = ai.state
    val scope = rememberCoroutineScope()
    var failed by remember { mutableStateOf(false) }
    val choose: (GoreeAiProvider?) -> Unit = { scope.launch { failed = !ai.choose(it) } }
    Page(text.back, onBack, bottom = { Soft(text.encrypted, style = MaterialTheme.typography.bodyMedium) }) {
        when {
            state.mustEnterAgain -> PageTitle(text.again, text.againDetail)
            state.chosen == GoreeAiProvider.GoreeCloudAi -> PageTitle(text.on, text.onServer)
            state.chosen == GoreeAiProvider.OpenRouter -> PageTitle(text.on, text.onOpenRouter)
            else -> PageTitle(text.off, if (state.saved.isEmpty()) text.offDetail else text.offSavedDetail)
        }
        if (!hasAiFeature) Soft(text.noFeatureYet, Modifier.padding(top = 10.dp))
        Route(state, text)
        when (state.chosen) {
            GoreeAiProvider.GoreeCloudAi -> Soft(text.whereServer, Modifier.padding(top = 14.dp))
            GoreeAiProvider.OpenRouter -> Soft(text.whereOpenRouter, Modifier.padding(top = 14.dp))
            null -> Unit
        }
        if (failed) Notice(text.notSaved, good = false)
        Text(
            if (state.saved.isEmpty()) text.connect else text.use,
            Modifier.padding(top = 36.dp, bottom = 4.dp).semantics { heading() },
            color = MaterialTheme.colorScheme.primary, style = MaterialTheme.typography.titleSmall
        )
        if (state.saved.isEmpty()) {
            val offers = !state.mustEnterAgain
            ConnectRow(AiIcons.server, text.server, text.serverOffer.takeIf { offers }) { onEnter(GoreeAiProvider.GoreeCloudAi) }
            Line()
            ConnectRow(AiIcons.key, text.openRouter, text.openRouterOffer.takeIf { offers }) { onEnter(GoreeAiProvider.OpenRouter) }
        } else Column(Modifier.selectableGroup()) {
            ChoiceRow(state.chosen == null, text.useNone, text.useNoneDetail, null, {}) { choose(null) }
            for (provider in GoreeAiProvider.entries) {
                val server = provider == GoreeAiProvider.GoreeCloudAi
                val name = if (server) text.server else text.openRouter
                Line()
                if (provider in state.saved) ChoiceRow(
                    state.chosen == provider, name, if (server) state.serverAddress.orEmpty().removePrefix("https://") else text.keySaved,
                    if (server) text.changeServer else text.changeOpenRouter, { onEnter(provider) }
                ) { choose(provider) }
                else ConnectRow(if (server) AiIcons.server else AiIcons.key, name, text.notConnected) { onEnter(provider) }
            }
        }
    }
}

@Composable
private fun Line() = HorizontalDivider(color = MaterialTheme.colorScheme.outlineVariant)

/** Where questions go: from this device to the AI in use, or nowhere. */
@Composable
private fun Route(state: GoreeAiState, text: GoreeAiText) {
    val (spoken, end) = when (state.chosen) {
        GoreeAiProvider.GoreeCloudAi -> text.questionsGoToServer to text.yourServer
        GoreeAiProvider.OpenRouter -> text.questionsGoToOpenRouter to text.openRouter
        null -> text.questionsGoNowhere to if (state.saved.isEmpty() && !state.mustEnterAgain) text.nowhereYet else text.nowhere
    }
    val live = state.chosen != null
    val line = MaterialTheme.colorScheme.primary
    val dots = MaterialTheme.colorScheme.outlineVariant
    Column(Modifier.fillMaxWidth().padding(top = 36.dp).clearAndSetSemantics { contentDescription = spoken }) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            Stop(AiIcons.phone, filled = true)
            Canvas(Modifier.weight(1f).height(64.dp)) {
                scale(if (layoutDirection == LayoutDirection.Rtl) -1f else 1f, 1f) {
                    val middle = size.height / 2
                    val width = 3.dp.toPx()
                    if (live) drawLine(line, Offset(0f, middle), Offset(size.width, middle), width)
                    else {
                        val stop = minOf(58.dp.toPx(), size.width * 0.4f)
                        drawLine(line, Offset(0f, middle), Offset(stop, middle), width)
                        drawLine(line, Offset(stop, middle - 10.dp.toPx()), Offset(stop, middle + 10.dp.toPx()), width, StrokeCap.Round)
                        drawLine(
                            dots, Offset(stop + 12.dp.toPx(), middle), Offset(size.width - 10.dp.toPx(), middle), width, StrokeCap.Round,
                            PathEffect.dashPathEffect(floatArrayOf(0.01f, 6.dp.toPx()))
                        )
                    }
                }
            }
            Stop(if (state.chosen == GoreeAiProvider.GoreeCloudAi) AiIcons.server else AiIcons.key.takeIf { live || state.mustEnterAgain }, live)
        }
        Row(Modifier.fillMaxWidth().padding(top = 10.dp), Arrangement.SpaceBetween) {
            Soft(text.thisDevice, style = MaterialTheme.typography.bodyMedium)
            Soft(end, style = MaterialTheme.typography.bodyMedium)
        }
    }
}

@Composable
private fun Stop(icon: ImageVector?, filled: Boolean) {
    val colors = MaterialTheme.colorScheme
    if (icon == null) Canvas(Modifier.size(64.dp)) {
        val width = 3.dp.toPx()
        drawRoundRect(
            colors.outlineVariant, Offset(width / 2, width / 2), Size(size.width - width, size.height - width), CornerRadius(20.dp.toPx()),
            Stroke(width, cap = StrokeCap.Round, pathEffect = PathEffect.dashPathEffect(floatArrayOf(0.01f, 6.dp.toPx())))
        )
    } else Box(
        Modifier.size(64.dp).background(if (filled) colors.primary else colors.surfaceVariant, RoundedCornerShape(22.dp)),
        contentAlignment = Alignment.Center
    ) { Icon(icon, null, Modifier.size(28.dp), if (filled) colors.onPrimary else colors.onSurfaceVariant) }
}

@Composable
private fun Name(name: String, detail: String?, modifier: Modifier, strong: Boolean = false) = Column(modifier) {
    Text(
        name, color = MaterialTheme.colorScheme.onBackground,
        style = MaterialTheme.typography.titleMedium.copy(
            fontSize = 18.sp, fontWeight = if (strong) FontWeight.SemiBold else FontWeight.Medium
        )
    )
    if (detail != null) Soft(detail, Modifier.padding(top = 2.dp), MaterialTheme.typography.bodyMedium)
}

@Composable
private fun ConnectRow(icon: ImageVector, name: String, detail: String?, onClick: () -> Unit) = Row(
    Modifier.fillMaxWidth().heightIn(min = 60.dp).clickable(role = Role.Button, onClick = onClick).padding(vertical = 16.dp),
    Arrangement.spacedBy(16.dp), Alignment.CenterVertically
) {
    Icon(icon, null, Modifier.size(26.dp), MaterialTheme.colorScheme.primary)
    Name(name, detail, Modifier.weight(1f))
    Icon(AiIcons.next, null, Modifier.size(20.dp), MaterialTheme.colorScheme.onSurfaceVariant)
}

@Composable
private fun ChoiceRow(
    selected: Boolean, name: String, detail: String, change: String?, onChange: () -> Unit, onSelect: () -> Unit
) = Row(verticalAlignment = Alignment.CenterVertically) {
    Row(
        Modifier.weight(1f).heightIn(min = 76.dp).selectable(selected, role = Role.RadioButton, onClick = onSelect)
            .padding(vertical = 12.dp),
        Arrangement.spacedBy(14.dp), Alignment.CenterVertically
    ) {
        RadioButton(selected, onClick = null)
        Name(name, detail, Modifier.weight(1f), strong = selected)
    }
    if (change != null) IconButton(onChange, Modifier.offset(x = 14.dp)) {
        Icon(AiIcons.next, change, Modifier.size(20.dp), MaterialTheme.colorScheme.onSurfaceVariant)
    }
}

@Composable
private fun Notice(message: String, good: Boolean) {
    val color = if (good) GoreeCloudTheme.colors.positive else GoreeCloudTheme.colors.negative
    Row(
        Modifier.padding(top = 14.dp).semantics(mergeDescendants = true) { liveRegion = LiveRegionMode.Polite },
        Arrangement.spacedBy(10.dp)
    ) {
        Icon(if (good) AiIcons.good else AiIcons.problem, null, Modifier.size(22.dp), color)
        Text(message, Modifier.weight(1f), color = color, style = MaterialTheme.typography.bodyLarge.copy(letterSpacing = 0.sp))
    }
}

/** What a test means for the person. Details that can never work are not saved. */
internal class AiVerdict(val message: String, val good: Boolean, val maySave: Boolean)

internal fun aiVerdict(check: GoreeAiCheck?, provider: GoreeAiProvider, text: GoreeAiText): AiVerdict {
    val server = provider == GoreeAiProvider.GoreeCloudAi
    fun bad(message: String, maySave: Boolean = false) = AiVerdict(message, good = false, maySave)
    return when (check) {
        null -> bad(text.addressInvalid)
        is GoreeAiCheck.Works -> {
            val left = check.dollarsLeft
            val message = when {
                server -> text.serverWorks
                left == null -> text.keyWorks
                left < 0.005 -> text.keyWorksEmpty
                else -> text.keyWorksWithLimit.replace(
                    "%s", NumberFormat.getCurrencyInstance().apply { currency = Currency.getInstance("USD") }.format(left)
                )
            }
            AiVerdict(message, good = true, maySave = true)
        }
        GoreeAiCheck.Refused -> bad(if (server) text.tokenRefused else text.keyRefused)
        GoreeAiCheck.ManagesAccount -> bad(text.keyManagesAccount)
        GoreeAiCheck.NotTrusted -> bad(text.notTrusted)
        GoreeAiCheck.NotGoreeCloudAi -> bad(text.notGoreeCloudAi)
        GoreeAiCheck.NoConnection -> bad(text.noConnection, maySave = true)
        GoreeAiCheck.TryLater -> bad(text.tryLater, maySave = true)
    }
}

@Composable
private fun Entry(ai: GoreeAi, provider: GoreeAiProvider, onDone: () -> Unit, text: GoreeAiText) {
    val server = provider == GoreeAiProvider.GoreeCloudAi
    val saved = provider in ai.state.saved
    val scope = rememberCoroutineScope()
    var address by rememberSaveable { mutableStateOf(ai.state.serverAddress.orEmpty()) }
    // Not saved across a restart of the screen, because Android would write it to storage without encryption.
    val secretField = remember { TextFieldState() }
    val secret = secretField.text.toString()
    var verdict by remember { mutableStateOf<AiVerdict?>(null) }
    var busy by remember { mutableStateOf(false) }
    var failed by remember { mutableStateOf(false) }
    var removing by remember { mutableStateOf(false) }
    // With nothing new typed, the saved details are the ones to test.
    val testsSaved = saved && secret.isEmpty() && (!server || address == ai.state.serverAddress)
    val complete = secret.isNotBlank() && (!server || address.isNotBlank())
    LaunchedEffect(address, secret) { verdict = null; failed = false } // A result is only about what was tested.
    fun run(action: suspend () -> Unit) {
        busy = true
        scope.launch { try { action() } finally { busy = false } }
    }
    fun test() = run {
        failed = false
        val check = when {
            server && testsSaved -> ai.checkServer()
            server -> ai.checkServer(address, secret)
            else -> ai.checkOpenRouter(if (testsSaved) null else secret)
        }
        verdict = aiVerdict(check, provider, text)
    }
    fun save() = run {
        // The button says "Save and use", so this is the person's own choice.
        val done = (if (server) ai.saveServer(address, secret) else ai.saveOpenRouter(secret)) && ai.choose(provider)
        if (done) onDone() else failed = true
    }

    Page(text.back, onDone, bottom = {
        val found = verdict
        when {
            busy -> MainButton(text.testing, enabled = false) {}
            testsSaved -> MainButton(text.testSaved, enabled = true, ::test)
            found == null -> MainButton(text.test, complete, ::test)
            else -> MainButton(if (server) text.saveServer else text.saveOpenRouter, found.maySave, ::save)
        }
        if (saved && secret.isEmpty()) QuietButton(text.remove, !busy, GoreeCloudTheme.colors.negative) { removing = true }
        else if (found != null) QuietButton(text.testAgain, !busy && complete, MaterialTheme.colorScheme.primary, ::test)
    }) {
        PageTitle(if (server) text.server else text.openRouter, if (server) text.serverEntry else text.openRouterEntry)
        val wrong = verdict?.let { !it.good && !it.maySave } == true
        if (server) Field(text.address) { modifier, shape, colors ->
            OutlinedTextField(
                address, { address = it.take(2048) }, modifier, enabled = !busy, isError = wrong, singleLine = true, shape = shape,
                colors = colors, placeholder = { Text(text.addressHint) },
                keyboardOptions = KeyboardOptions(autoCorrectEnabled = false, keyboardType = KeyboardType.Uri)
            )
        }
        Field(if (server) text.token else text.key) { modifier, shape, colors ->
            OutlinedSecureTextField(
                secretField, modifier, enabled = !busy, isError = wrong, shape = shape, colors = colors,
                inputTransformation = InputTransformation.maxLengthTrim(2048)
            )
        }
        if (saved && secret.isEmpty() && verdict == null) Soft(if (server) text.savedToken else text.savedKey, Modifier.padding(top = 14.dp))
        verdict?.let { Notice(it.message, it.good) }
        if (failed) Notice(text.notSaved, good = false)
        if (!wrong) {
            Text(
                text.where, Modifier.padding(top = 36.dp, bottom = 4.dp).semantics { heading() },
                color = MaterialTheme.colorScheme.onBackground, style = MaterialTheme.typography.titleMedium
            )
            Soft(if (server) text.whereServer else text.whereOpenRouter)
        }
    }

    if (removing) AlertDialog(
        onDismissRequest = { removing = false },
        title = { Text(if (server) text.removeServerTitle else text.removeOpenRouterTitle) },
        text = { Text(text.removeDetail) },
        confirmButton = {
            TextButton({
                removing = false
                run { if (ai.remove(provider)) onDone() else failed = true }
            }) { Text(text.removeConfirm, color = GoreeCloudTheme.colors.negative) }
        },
        dismissButton = { TextButton({ removing = false }) { Text(text.cancel) } }
    )
}

@Composable
private fun MainButton(label: String, enabled: Boolean, onClick: () -> Unit) = Button(
    onClick, Modifier.fillMaxWidth().heightIn(min = 56.dp), enabled, shape = RoundedCornerShape(50),
    colors = ButtonDefaults.buttonColors(
        // The label stays readable, because it says what comes next.
        disabledContainerColor = MaterialTheme.colorScheme.surfaceVariant,
        disabledContentColor = MaterialTheme.colorScheme.onSurfaceVariant
    )
) { Text(label, textAlign = TextAlign.Center, style = MaterialTheme.typography.titleMedium.copy(fontSize = 17.sp)) }

@Composable
private fun QuietButton(label: String, enabled: Boolean, color: Color, onClick: () -> Unit) =
    TextButton(onClick, Modifier.fillMaxWidth().padding(top = 8.dp).heightIn(min = 48.dp), enabled) {
        Text(label, color = if (enabled) color else color.copy(alpha = 0.5f), style = MaterialTheme.typography.titleMedium)
    }

@Composable
private fun Field(label: String, input: @Composable (Modifier, Shape, TextFieldColors) -> Unit) {
    // The field itself carries the label for TalkBack, so it is not read twice.
    Text(
        label, Modifier.padding(top = 24.dp, bottom = 8.dp).clearAndSetSemantics {},
        color = MaterialTheme.colorScheme.onBackground, style = MaterialTheme.typography.titleSmall
    )
    val fill = MaterialTheme.colorScheme.surfaceVariant
    input(
        Modifier.fillMaxWidth().heightIn(min = 60.dp).semantics { contentDescription = label }, RoundedCornerShape(18.dp),
        OutlinedTextFieldDefaults.colors(
            focusedContainerColor = fill, unfocusedContainerColor = fill, disabledContainerColor = fill, errorContainerColor = fill,
            unfocusedBorderColor = MaterialTheme.colorScheme.outline
        )
    )
}

/** Simple line icons, drawn for this screen on a 24-unit grid. */
private object AiIcons {
    val back = icon("M19 12H5M11 6L5 12L11 18", 2f, mirror = true)
    val next = icon("M9 5L16 12L9 19", 2f, mirror = true)
    val phone = icon("M9.5 2.5H14.5A2.5 2.5 0 0 1 17 5V19A2.5 2.5 0 0 1 14.5 21.5H9.5A2.5 2.5 0 0 1 7 19V5A2.5 2.5 0 0 1 9.5 2.5ZM11 18.5H13")
    val server = icon(
        "M5 4H19A2 2 0 0 1 21 6V9A2 2 0 0 1 19 11H5A2 2 0 0 1 3 9V6A2 2 0 0 1 5 4Z" +
            "M5 13H19A2 2 0 0 1 21 15V18A2 2 0 0 1 19 20H5A2 2 0 0 1 3 18V15A2 2 0 0 1 5 13ZM7 7.5H7.01M7 16.5H7.01M12 7.5H17M12 16.5H17"
    )
    val key = icon("M12.5 15A4.5 4.5 0 1 1 3.5 15A4.5 4.5 0 1 1 12.5 15ZM11.5 11.5L20 3M16 7L19 10")
    val good = icon("M21 12A9 9 0 1 1 3 12A9 9 0 1 1 21 12ZM8 12.5L10.7 15.2L16 9.5", 2f)
    val problem = icon("M21 12A9 9 0 1 1 3 12A9 9 0 1 1 21 12ZM12 7.5V13M12 16.5H12.01", 2f)

    private fun icon(path: String, width: Float = 1.8f, mirror: Boolean = false): ImageVector =
        ImageVector.Builder(defaultWidth = 24.dp, defaultHeight = 24.dp, viewportWidth = 24f, viewportHeight = 24f, autoMirror = mirror)
            .addPath(
                PathParser().parsePathString(path).toNodes(), stroke = SolidColor(Color.Black), strokeLineWidth = width,
                strokeLineCap = StrokeCap.Round, strokeLineJoin = StrokeJoin.Round
            ).build()
}
