package com.goreecloud.ui.material3

import androidx.activity.compose.BackHandler
import androidx.compose.animation.core.Animatable
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.focusGroup
import androidx.compose.foundation.gestures.Orientation
import androidx.compose.foundation.gestures.detectTapGestures
import androidx.compose.foundation.gestures.draggable
import androidx.compose.foundation.gestures.rememberDraggableState
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyListScope
import androidx.compose.foundation.lazy.LazyListState
import androidx.compose.foundation.lazy.rememberLazyListState
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.selection.selectable
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.BasicTextField
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.text.TextAutoSize
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.runtime.saveable.Saver
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.clipToBounds
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.draw.drawWithContent
import androidx.compose.ui.draw.rotate
import androidx.compose.ui.draw.shadow
import androidx.compose.ui.focus.FocusRequester
import androidx.compose.ui.focus.focusProperties
import androidx.compose.ui.focus.focusRequester
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.BlendMode
import androidx.compose.ui.graphics.BlurEffect
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.compositeOver
import androidx.compose.ui.graphics.Shape
import androidx.compose.ui.graphics.TileMode
import androidx.compose.ui.graphics.CompositingStrategy
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.StrokeJoin
import androidx.compose.ui.graphics.TransformOrigin
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.graphics.luminance
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.graphics.vector.PathParser
import androidx.compose.ui.input.InputMode
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.layout.onSizeChanged
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.LocalFocusManager
import androidx.compose.ui.platform.LocalInputModeManager
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.semantics.*
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import kotlinx.coroutines.launch

/**
 * How a sidebar is painted. An app that is unsure keeps [Glass]. [Pieces] is glass in separate parts, for [GoreeSidebarColumns]
 * and [GoreeSidebarPieces]. [Soft] is a pale tint of the app's color, and a deep one in dark.
 */
enum class GoreeSidebarLook { Glass, Plain, Color, Artwork, Pieces, Soft }

/** [Tall] holds a list, folders or a search. [Columns] takes a [GoreeSidebarColumns]. [Low] sits near the thumb, above a [GoreeSidebarBar]. */
enum class GoreeSidebarLayout(internal val width: Dp) { Tall(312.dp), Columns(326.dp), Slim(100.dp), Low(312.dp) }

/** The app's own colors, for the color and artwork looks and for the first of two columns. [soft] and [onSoft] are for the soft look, and [surface] is the ground of the plain and glass ones. */
@Immutable
data class GoreeSidebarColors(
    val container: Color, val content: Color, val selected: Color, val onSelected: Color,
    val soft: Color = Color.Unspecified, val onSoft: Color = Color.Unspecified, val surface: Color = Color.Unspecified
)

object GoreeSidebarDefaults {
    /** Deep in both appearances. */
    @Composable
    fun colors(): GoreeSidebarColors = MaterialTheme.colorScheme.run {
        if (background.luminance() < 0.5f) GoreeSidebarColors(primaryContainer, onPrimaryContainer, primary, onPrimary)
        else GoreeSidebarColors(primary, onPrimary, primaryContainer, onPrimaryContainer)
    }
}

/** Whether the sidebar is open. It survives a rotation. */
@Stable
class GoreeSidebarState internal constructor(open: Boolean) {
    var isOpen by mutableStateOf(open)
        private set
    internal val opener = FocusRequester()
    internal var openerShown = false
    internal var barHeight by mutableIntStateOf(0)
    /** How many levels are above the one in front, at most 2, and how to go up one. */
    internal var depth by mutableIntStateOf(0)
    internal var goUp by mutableStateOf<(() -> Unit)?>(null)
    /** What is inside asked for: parts that paint themselves, or a ground on which cards stand out. */
    internal var split by mutableStateOf(false)
    internal var cards by mutableStateOf(false)
    internal var slim by mutableStateOf(false)

    /** True while the sidebar stays open beside the page. It has no button then. */
    var stays by mutableStateOf(false)
        internal set

    fun open() { isOpen = true }
    fun close() { isOpen = false }
}

@Composable
fun rememberGoreeSidebarState(initiallyOpen: Boolean = false): GoreeSidebarState =
    rememberSaveable(saver = Saver({ listOf(it.isOpen, it.slim) }, { (open, slim) -> GoreeSidebarState(open).apply { this.slim = slim } })) { GoreeSidebarState(initiallyOpen) }

/** Colors inside the sidebar. The color look replaces them all. */
@Immutable
internal data class Ink(val text: Color, val soft: Color, val quiet: Color, val line: Color, val pick: Color, val onPick: Color)

/** What the parts of a sidebar need to know about it. */
@Immutable
internal data class Sidebar(
    val state: GoreeSidebarState, val layout: GoreeSidebarLayout, val look: GoreeSidebarLook,
    val colors: GoreeSidebarColors, val closeLabel: String, val ink: Ink, val glass: GlassScene?,
    /** Stays open beside the page. [slimLabel] is null when it cannot become slim. */
    val stays: Boolean, val slimLabel: String?
) {
    /** Two columns that became slim show only the first one. */
    val railOnly: Boolean get() = stays && state.slim && layout == GoreeSidebarLayout.Columns
}

internal val LocalSidebar = compositionLocalOf<Sidebar> { error("Use the parts of a sidebar inside GoreeSidebar") }

/**
 * A floating sidebar for phones. It opens over the [page]; with [pageAside] the page moves aside instead.
 *
 * Open it with a [GoreeSidebarButton], which people can see. Back, a tap beside it, a swipe toward the edge and its
 * close button close it. While it is open, touch, the keyboard and a screen reader cannot reach the page.
 *
 * It is frosted glass unless the app picks another [look], or has turned glass off with [GoreeFrostedGlass]. Glass
 * turns solid before Android 12, in battery saver, with more contrast, and when the page moves aside.
 *
 * @param name what a screen reader calls it, such as the app's name.
 * @param fromEnd opens it from the other side, for the thumb of the right hand. Use a [GoreeSidebarButton] with `thumb` then.
 * @param openBySwipe also opens it with a swipe across the page, beside the button. Leave it off on a page that is itself swiped sideways.
 * @param stayOpen keeps it open beside the page from 840 dp on, such as on a tablet. There a button makes it slim, unless
 * [slimLabel] is null.
 */
@Composable
fun GoreeSidebar(
    state: GoreeSidebarState,
    name: String,
    sidebar: @Composable ColumnScope.() -> Unit,
    modifier: Modifier = Modifier,
    layout: GoreeSidebarLayout = GoreeSidebarLayout.Tall,
    look: GoreeSidebarLook = GoreeSidebarLook.Glass,
    pageAside: Boolean = false,
    colors: GoreeSidebarColors = GoreeSidebarDefaults.colors(),
    closeLabel: String = "Close sidebar",
    fromEnd: Boolean = false,
    openBySwipe: Boolean = false,
    stayOpen: Boolean = false,
    slimLabel: String? = "Make the sidebar slim",
    wideLabel: String = "Make the sidebar wide",
    page: @Composable () -> Unit
) {
    require(name.isNotBlank() && closeLabel.isNotBlank() && slimLabel?.isBlank() != true && wideLabel.isNotBlank()) { "A sidebar and its buttons need a name" }
    require(!pageAside || !fromEnd && !stayOpen) { "A page that moves aside needs a sidebar at the start that does not stay open" }
    // The page keeps its place, such as how far it was scrolled, when the sidebar starts or stops to stay.
    val now by rememberUpdatedState(page)
    val kept = remember { movableContentOf { now() } }
    val scope = rememberCoroutineScope()
    val rightToLeft = LocalLayoutDirection.current == LayoutDirection.Rtl
    val onRight = rightToLeft != fromEnd
    val frosted = look == GoreeSidebarLook.Glass || look == GoreeSidebarLook.Pieces
    val glass = rememberSidebarGlass(frosted && !pageAside && !state.stays)
    val shown = remember { Animatable(if (state.isOpen) 1f else 0f) }
    val motion = MaterialTheme.motionScheme.defaultSpatialSpec<Float>()
    val inside = remember { FocusRequester() }
    val focus = LocalFocusManager.current
    val input = LocalInputModeManager.current
    var wasOpen by remember { mutableStateOf(state.isOpen) }
    LaunchedEffect(state.isOpen) {
        if (state.isOpen) {
            // A keyboard starts inside. After a tap nothing takes focus, or a search field would bring up the keyboard.
            focus.clearFocus()
            if (input.inputMode == InputMode.Keyboard) runCatching { inside.requestFocus() }
        } else if (wasOpen && state.openerShown) runCatching { state.opener.requestFocus() }
        wasOpen = state.isOpen
        shown.animateTo(if (state.isOpen) 1f else 0f, motion)
    }
    BackHandler(state.isOpen) { state.goUp?.invoke() ?: state.close() }
    val there by remember { derivedStateOf { shown.value > 0.001f } }
    // Read here, so that a new density or size of text alone is noticed too.
    val density = LocalDensity.current
    BoxWithConstraints(modifier.fillMaxSize()) {
        val room = with(density) { constraints.maxWidth.toDp() }
        val stays = stayOpen && room >= STAYS
        SideEffect { state.stays = stays }
        val font = density.fontScale
        val width = sidebarWidth(layout, room, font)
        val sidebarNow = Sidebar(state, if (stays && state.slim && layout != GoreeSidebarLayout.Columns) GoreeSidebarLayout.Slim else layout, look, colors, closeLabel, ink(look, colors), glass, stays, if (state.slim) wideLabel else slimLabel)
        if (stays) {
            LaunchedEffect(Unit) { state.close() }
            val slimWidth = if (layout == GoreeSidebarLayout.Columns) railWidth(font) else sidebarWidth(GoreeSidebarLayout.Slim, room, font)
            val beside: @Composable () -> Unit = {
                Box(
                    Modifier.windowInsetsPadding(WindowInsets.safeDrawing.only(WindowInsetsSides.Vertical + if (fromEnd) WindowInsetsSides.End else WindowInsetsSides.Start))
                        .padding(EDGE).width(if (state.slim && slimLabel != null) slimWidth else width).fillMaxHeight().semantics { paneTitle = name }.focusGroup()
                ) { Sheet(sidebarNow, sidebar) }
            }
            Row(Modifier.fillMaxSize()) {
                if (!fromEnd) beside()
                Box(Modifier.weight(1f).fillMaxHeight(), propagateMinConstraints = true) { kept() }
                if (fromEnd) beside()
            }
            return@BoxWithConstraints
        }
        val size = with(density) { width.toPx() }.coerceAtLeast(1f)
        val part = { shown.value.coerceIn(0f, 1f) }
        // The page. Behind an open sidebar nobody hears of it, and focus cannot go there.
        val aside = if (!pageAside) Modifier else Modifier.background(MaterialTheme.colorScheme.primaryContainer).graphicsLayer {
            val way = if (rightToLeft) -1 else 1
            transformOrigin = TransformOrigin(if (rightToLeft) 1f else 0f, 0.5f)
            translationX = way * part() * (width + 24.dp).toPx()
            scaleX = 1f - 0.1f * part()
            scaleY = scaleX
            shape = RoundedCornerShape((GeneratedGoreePalettes.radiusXL * part()).dp)
            clip = part() > 0f
        }
        // Between separate pieces the page is a calm, blurred ground.
        val calm = if (look != GoreeSidebarLook.Pieces || glass == null) Modifier else Modifier.graphicsLayer {
            val radius = 14.dp.toPx() * part()
            renderEffect = if (radius > 0.5f) BlurEffect(radius, radius, TileMode.Clamp) else null
        }
        val swipe = if (!openBySwipe) Modifier else Modifier.draggable(
            rememberDraggableState { moved -> scope.launch { shown.snapTo((shown.value + (if (onRight) -moved else moved) / size).coerceIn(0f, 1f)) } },
            Orientation.Horizontal, enabled = !state.isOpen,
            onDragStopped = { speed ->
                val toward = if (onRight) -speed else speed
                if (toward > -FAST && (shown.value > 0.33f || toward > FAST)) state.open() else shown.animateTo(0f, motion)
            }
        )
        Box(
            aside.then(calm).fillMaxSize().then(swipe).then(if (state.isOpen) Modifier.clearAndSetSemantics { } else Modifier)
        ) { SidebarPage(glass.takeIf { there || state.isOpen }) { kept() } }
        if (!there && !state.isOpen) return@BoxWithConstraints
        val scrim = MaterialTheme.colorScheme.scrim
        val dim = if (pageAside) 0.24f else if (glass != null) 0.5f else 1f
        Box(
            Modifier.fillMaxSize().drawWithContent { drawRect(scrim, alpha = part() * dim) }
                .pointerInput(state) { detectTapGestures { state.close() } }
                .semantics { contentDescription = closeLabel; onClick { state.close(); true } }
        )
        val side = Modifier.windowInsetsPadding(WindowInsets.safeDrawing.only(WindowInsetsSides.Horizontal + WindowInsetsSides.Top))
        val low = layout == GoreeSidebarLayout.Low
        val under = with(LocalDensity.current) { if (low) state.barHeight.toDp() else 0.dp }
        Box(
            Modifier.align(if (low) { if (fromEnd) Alignment.BottomEnd else Alignment.BottomStart } else if (fromEnd) Alignment.TopEnd else Alignment.TopStart).then(side)
                .then(if (under > 0.dp) Modifier.padding(bottom = under) else Modifier.windowInsetsPadding(WindowInsets.safeDrawing.only(WindowInsetsSides.Bottom)))
                .padding(EDGE).width(width).then(if (low) Modifier else Modifier.fillMaxHeight())
                .graphicsLayer {
                    val away = 1f - part()
                    if (low) { translationY = away * 32.dp.toPx(); alpha = part() }
                    else translationX = (if (onRight) 1 else -1) * away * (size + 32.dp.toPx())
                }
                .draggable(
                    rememberDraggableState { moved ->
                        scope.launch { shown.snapTo((shown.value + (if (onRight) -moved else moved) / size).coerceIn(0f, 1f)) }
                    },
                    Orientation.Horizontal, enabled = state.isOpen,
                    onDragStopped = { speed ->
                        val away = if (onRight) speed else -speed
                        if (shown.value < 0.67f || away > FAST) state.close() else shown.animateTo(1f, motion)
                    }
                )
                .semantics { paneTitle = name; dismiss { state.close(); true } }
                .focusRequester(inside).focusProperties { onExit = { if (state.isOpen) cancelFocusChange() } }.focusGroup()
        ) { Sheet(sidebarNow, sidebar) }
    }
}

/** The surface under the parts of a sidebar, with the edges of the levels above it. */
@Composable
private fun Sheet(sidebar: Sidebar, content: @Composable ColumnScope.() -> Unit) = CompositionLocalProvider(LocalSidebar provides sidebar) {
    val (state, _, look, colors, _, ink) = sidebar
    val shape = RoundedCornerShape(GeneratedGoreePalettes.radiusXL.dp)
    val depth = state.depth
    val lens = groundColor(colors)
    val edge = MaterialTheme.colorScheme.primaryContainer.copy(alpha = 0.6f).compositeOver(lens)
    val rim = MaterialTheme.colorScheme.outlineVariant
    val outside = if (depth == 0) Modifier else Modifier.drawBehind {
        for (level in depth downTo 1) {
            val inset = 14.dp.toPx() * level
            val corner = Offset(inset, STEP.toPx() * (depth - level))
            val area = Size(size.width - 2 * inset, size.height / 2)
            val round = CornerRadius(34.dp.toPx())
            drawRoundRect(edge, corner, area, round)
            drawRoundRect(rim, corner, area, round, Stroke(1.dp.toPx()))
        }
    }.padding(top = STEP * depth)
    // Cards need a ground they stand out from. In dark they are the lighter part.
    val dark = MaterialTheme.colorScheme.background.luminance() < 0.5f
    val ground = if (state.cards && !dark && look != GoreeSidebarLook.Color && look != GoreeSidebarLook.Soft) Modifier.background(ink.quiet.copy(alpha = 0.72f)) else Modifier
    val parts: @Composable () -> Unit = { Column(ground, content = content) }
    Box(outside, propagateMinConstraints = true) {
        when {
            look == GoreeSidebarLook.Pieces && state.split -> Column(content = content)
            look == GoreeSidebarLook.Glass || look == GoreeSidebarLook.Pieces -> SidebarGlass(sidebar.glass, shape, solid = colors.surface, content = parts)
            else -> Surface(
                shape = shape, color = when (look) { GoreeSidebarLook.Color -> colors.container; GoreeSidebarLook.Soft -> softColor(colors); else -> lens },
                contentColor = ink.text, shadowElevation = 12.dp, border = BorderStroke(1.dp, ink.line), content = parts
            )
        }
    }
}

/** One of the separate pieces. */
@Composable
internal fun Piece(modifier: Modifier = Modifier, content: @Composable ColumnScope.() -> Unit) =
    SidebarGlass(LocalSidebar.current.glass, RoundedCornerShape(30.dp), modifier, LocalSidebar.current.colors.surface) { Column(content = content) }

@Composable
internal fun groundColor(colors: GoreeSidebarColors) = colors.surface.takeIf { it != Color.Unspecified } ?: GoreeCloudTheme.colors.lensSolid

@Composable
internal fun softColor(colors: GoreeSidebarColors) = colors.soft.takeIf { it != Color.Unspecified } ?: MaterialTheme.colorScheme.primaryContainer

/** The first of two columns grows a little with larger text. */
internal fun railWidth(fontScale: Float): Dp = 80.dp * fontScale.coerceIn(1f, 1.4f)

/** Wider with larger text. At least 56 dp of the page stays free to tap. */
internal fun sidebarWidth(layout: GoreeSidebarLayout, available: Dp, fontScale: Float): Dp =
    minOf(layout.width * maxOf(1f, fontScale), maxOf(available - EDGE - FREE, 0.dp))

@Composable
private fun ink(look: GoreeSidebarLook, colors: GoreeSidebarColors): Ink = MaterialTheme.colorScheme.run {
    if (look == GoreeSidebarLook.Color) Ink(
        colors.content, colors.content, colors.content.copy(alpha = 0.14f), colors.content.copy(alpha = 0.28f), colors.selected, colors.onSelected
    ) else if (look == GoreeSidebarLook.Soft) {
        val on = colors.onSoft.takeIf { it != Color.Unspecified } ?: onPrimaryContainer
        val soft = softColor(colors)
        Ink(on, on, on.copy(alpha = 0.09f).compositeOver(soft), on.copy(alpha = 0.24f).compositeOver(soft), if (background.luminance() < 0.5f) on.copy(alpha = 0.13f).compositeOver(soft) else surface, on)
    } else Ink(onSurface, onSurfaceVariant, surfaceVariant, outlineVariant, primaryContainer, onPrimaryContainer)
}

/**
 * The button that opens the sidebar. Put it where people see it, at the top of the page or beside a bottom bar. With [thumb] it
 * is larger and has the app's color, for the lower corner of the page. While the sidebar stays open, there is no button.
 */
@Composable
fun GoreeSidebarButton(state: GoreeSidebarState, modifier: Modifier = Modifier, label: String = "Open sidebar", thumb: Boolean = false) {
    validateControlLabel(label)
    if (state.stays) return
    DisposableEffect(state) { state.openerShown = true; onDispose { state.openerShown = false } }
    Surface(
        onClick = state::open, modifier = modifier.sizeIn(minWidth = if (thumb) 60.dp else 48.dp, minHeight = if (thumb) 60.dp else 48.dp).focusRequester(state.opener).semantics { contentDescription = label },
        shape = CircleShape, color = if (thumb) MaterialTheme.colorScheme.primary else GoreeCloudTheme.colors.lensSolid,
        contentColor = if (thumb) MaterialTheme.colorScheme.onPrimary else MaterialTheme.colorScheme.onSurface, shadowElevation = if (thumb) 6.dp else 2.dp
    ) { Box(contentAlignment = Alignment.Center) { Icon(MENU, null, Modifier.size(24.dp)) } }
}

/** A floating bottom bar with the button of the sidebar beside it. A [GoreeSidebarLayout.Low] sidebar opens above it. */
@Composable
fun GoreeSidebarBar(
    state: GoreeSidebarState, destinations: List<GoreeDestination>, selectedId: String, onDestinationSelected: (String) -> Unit,
    modifier: Modifier = Modifier, openLabel: String = "Open sidebar"
) {
    DisposableEffect(state) { onDispose { state.barHeight = 0 } }
    Row(modifier.fillMaxWidth().onSizeChanged { state.barHeight = it.height }, verticalAlignment = Alignment.CenterVertically) {
        GoreeSidebarButton(state, Modifier.navigationBarsPadding().padding(start = EDGE).size(58.dp), openLabel)
        GoreeFloatingNavigationBar(destinations, selectedId, onDestinationSelected, Modifier.weight(1f))
    }
}

/** The app's icon and name, with the close button. In the artwork look, [artwork] is drawn at the end over the app's color. */
@Composable
fun GoreeSidebarHeader(
    title: String, modifier: Modifier = Modifier, detail: String? = null,
    icon: (@Composable () -> Unit)? = null, artwork: (@Composable BoxScope.() -> Unit)? = null
) {
    val sidebar = LocalSidebar.current
    val (state, layout, look, colors, closeLabel, ink) = sidebar
    val art = look == GoreeSidebarLook.Artwork
    if (layout == GoreeSidebarLayout.Slim && sidebar.stays) {
        Column(modifier.fillMaxWidth().padding(top = 14.dp, bottom = 10.dp), Arrangement.spacedBy(10.dp), Alignment.CenterHorizontally) {
            Box(Modifier.size(48.dp), Alignment.Center) { icon?.invoke() }
            SlimButton()
        }
        return
    }
    if (layout == GoreeSidebarLayout.Slim) {
        // No room for a close button that everyone sees. A screen reader and the keyboard still reach one.
        Column(modifier.fillMaxWidth().padding(top = 14.dp, bottom = 10.dp), horizontalAlignment = Alignment.CenterHorizontally) {
            Box(
                Modifier.size(48.dp).clip(RoundedCornerShape(GeneratedGoreePalettes.radiusSM.dp))
                    .clickable(onClickLabel = closeLabel, role = Role.Button) { state.close() }.semantics(true) { contentDescription = closeLabel },
                Alignment.Center
            ) { icon?.invoke() }
        }
        return
    }
    Box(
        modifier.fillMaxWidth().then(if (art) Modifier.padding(bottom = 12.dp).clipToBounds().background(colors.container).heightIn(min = 148.dp) else Modifier)
    ) {
        if (art && artwork != null) Box(Modifier.matchParentSize(), Alignment.BottomEnd, content = artwork)
        Row(
            Modifier.fillMaxWidth().then(if (art) Modifier.heightIn(min = 148.dp).padding(22.dp, 10.dp, 10.dp, 20.dp) else Modifier.padding(if (layout == GoreeSidebarLayout.Columns) 16.dp else 22.dp, 14.dp, 14.dp, 10.dp)),
            Arrangement.spacedBy(12.dp), if (art) Alignment.Bottom else Alignment.CenterVertically
        ) {
            if (!art && icon != null) Box(
                // On the app's own color, a thin line keeps the edge of its icon in view.
                Modifier.size(44.dp).then(if (look == GoreeSidebarLook.Color) Modifier.border(1.5.dp, ink.line, RoundedCornerShape(GeneratedGoreePalettes.radiusSM.dp)) else Modifier),
                Alignment.Center
            ) { icon() }
            Column(Modifier.weight(1f)) {
                Text(
                    title, Modifier.semantics { heading() }, if (art) colors.content else ink.text,
                    fontSize = if (art) 26.sp else 20.sp, lineHeight = if (art) 30.sp else 24.sp, fontWeight = FontWeight.Bold
                )
                if (detail != null) Text(detail, color = if (art) colors.content else ink.soft, fontSize = 14.sp, lineHeight = 19.sp)
            }
            GoreeSidebarCloseButton(if (art) Modifier.align(Alignment.Top) else Modifier)
        }
    }
}

/** The close button, for an app that writes a header of its own. A [GoreeSidebarHeader] already has it. Beside the page it makes the sidebar slim. */
@Composable
fun GoreeSidebarCloseButton(modifier: Modifier = Modifier) {
    val (state, _, look, colors, closeLabel, ink) = LocalSidebar.current
    if (LocalSidebar.current.stays) return SlimButton(modifier)
    val art = look == GoreeSidebarLook.Artwork
    Box(
        modifier.minimumInteractiveComponentSize().size(44.dp).clip(CircleShape).background(if (art) colors.content.copy(alpha = 0.18f) else ink.quiet)
            .clickable(role = Role.Button) { state.close() }.semantics { contentDescription = closeLabel },
        Alignment.Center
    ) { Icon(CLOSE, null, Modifier.size(20.dp), if (art) colors.content else ink.text) }
}

/** Beside the page, this takes the place of the close button. */
@Composable
internal fun SlimButton(modifier: Modifier = Modifier) {
    val sidebar = LocalSidebar.current
    val label = sidebar.slimLabel ?: return
    Box(
        modifier.minimumInteractiveComponentSize().size(44.dp).clip(CircleShape).background(if (sidebar.railOnly) Color.Transparent else sidebar.ink.quiet)
            .clickable(role = Role.Button) { sidebar.state.slim = !sidebar.state.slim }.semantics { contentDescription = label },
        Alignment.Center
    ) { Icon(MENU, null, Modifier.size(21.dp), if (sidebar.railOnly) sidebar.colors.content else sidebar.ink.text) }
}

/** The part that scrolls. The header and [GoreeSidebarEnd] stay in place. */
@Composable
fun ColumnScope.GoreeSidebarList(modifier: Modifier = Modifier, list: LazyListState = rememberLazyListState(), content: LazyListScope.() -> Unit) {
    LazyColumn(
        modifier.weight(1f, fill = LocalSidebar.current.layout != GoreeSidebarLayout.Low).fadedEnd(), list,
        contentPadding = PaddingValues(start = 12.dp, end = 12.dp, bottom = 24.dp), content = content
    )
}

/** Shows that a list goes on. */
private fun Modifier.fadedEnd() = graphicsLayer { compositingStrategy = CompositingStrategy.Offscreen }.drawWithContent {
    drawContent()
    val from = size.height - 24.dp.toPx()
    if (from > 0) drawRect(Brush.verticalGradient(listOf(Color.Black, Color.Transparent), from, size.height), topLeft = Offset(0f, from), blendMode = BlendMode.DstIn)
}

/** One place. A tap goes there and closes the sidebar. [icon] is decorative. With an [iconColor] it sits in a square of that color. */
@Composable
fun GoreeSidebarItem(
    label: String, onClick: () -> Unit, modifier: Modifier = Modifier, selected: Boolean = false, enabled: Boolean = true,
    detail: String? = null, count: String? = null, iconColor: Color = Color.Unspecified, onIconColor: Color = Color.White, icon: (@Composable () -> Unit)? = null
) {
    val sidebar = LocalSidebar.current
    val ink = sidebar.ink
    val go = { sidebar.state.close(); onClick() }
    if (sidebar.layout == GoreeSidebarLayout.Slim) {
        Stacked(label, selected, enabled, Role.Tab, ink.text, ink.pick, ink.onPick, modifier, go, icon = icon ?: {})
        return
    }
    Row(
        modifier.fillMaxWidth().alpha(if (enabled) 1f else DISABLED).clip(ROW).background(if (selected) ink.pick else Color.Transparent)
            .selectable(selected, enabled = enabled, role = Role.Tab, onClick = go).heightIn(min = 52.dp).padding(horizontal = 16.dp, vertical = 8.dp),
        Arrangement.spacedBy(14.dp), Alignment.CenterVertically
    ) {
        val color = if (selected) ink.onPick else ink.text
        CompositionLocalProvider(LocalContentColor provides color) {
            if (icon != null) if (iconColor == Color.Unspecified) Box(Modifier.size(22.dp), Alignment.Center) { icon() } else Box(
                Modifier.size(34.dp).background(iconColor, RoundedCornerShape(12.dp)), Alignment.Center
            ) { CompositionLocalProvider(LocalContentColor provides onIconColor) { Box(Modifier.size(20.dp), Alignment.Center) { icon() } } }
            Column(Modifier.weight(1f)) {
                Text(label, color = color, fontSize = 16.sp, lineHeight = 21.sp, fontWeight = if (selected) FontWeight.Bold else FontWeight.Medium)
                if (detail != null) Text(detail, color = if (selected) ink.onPick else ink.soft, fontSize = 14.sp, lineHeight = 18.sp)
            }
            if (count != null) Text(count, color = if (selected) ink.onPick else ink.soft, fontSize = 14.sp, fontWeight = FontWeight.Bold)
        }
    }
}

/** A small heading, with an optional button such as New folder. */
@Composable
fun GoreeSidebarSection(label: String, modifier: Modifier = Modifier, addLabel: String? = null, onAdd: () -> Unit = {}) {
    val ink = LocalSidebar.current.ink
    if (LocalSidebar.current.layout == GoreeSidebarLayout.Slim) return
    Row(modifier.fillMaxWidth().padding(top = 4.dp).heightIn(min = 44.dp).padding(start = 16.dp), verticalAlignment = Alignment.CenterVertically) {
        Text(label, Modifier.weight(1f).semantics { heading() }, ink.soft, fontSize = 14.sp, lineHeight = 19.sp, fontWeight = FontWeight.Bold)
        if (addLabel != null) Box(
            Modifier.size(48.dp).clip(CircleShape).clickable(role = Role.Button, onClick = onAdd).semantics { contentDescription = addLabel }, Alignment.Center
        ) { Icon(PLUS, null, Modifier.size(20.dp), ink.soft) }
    }
}

/**
 * One folder of a tree. Its name goes there, and the arrow shows or hides what is inside.
 * @param depth 0 for the outermost folders.
 * @param expanded null when there is nothing inside.
 */
@Composable
fun GoreeSidebarFolder(
    label: String, onClick: () -> Unit, modifier: Modifier = Modifier, depth: Int = 0, expanded: Boolean? = null, onExpand: (Boolean) -> Unit = {},
    selected: Boolean = false, showLabel: String = "Show folders inside", hideLabel: String = "Hide folders inside"
) {
    require(depth >= 0)
    val state = LocalSidebar.current.state
    val ink = LocalSidebar.current.ink
    val color = if (selected) ink.onPick else ink.text
    // Deep folders stop moving inward, so their names keep room.
    Row(
        modifier.padding(start = 20.dp * minOf(depth, 5)).fillMaxWidth().height(IntrinsicSize.Min).heightIn(min = 52.dp).clip(ROW)
            .background(if (selected) ink.pick else Color.Transparent), verticalAlignment = Alignment.CenterVertically
    ) {
        if (expanded == null) Spacer(Modifier.width(44.dp)) else Box(
            Modifier.width(44.dp).fillMaxHeight().clip(ROW).clickable(role = Role.Button) { onExpand(!expanded) }
                .semantics { contentDescription = label + ", " + if (expanded) hideLabel else showLabel },
            Alignment.Center
        ) { Icon(ARROW, null, Modifier.size(18.dp).rotate(if (expanded) 90f else 0f), color) }
        Row(
            Modifier.weight(1f).fillMaxHeight().clip(ROW).selectable(selected, role = Role.Tab) { state.close(); onClick() }.padding(top = 8.dp, bottom = 8.dp, end = 16.dp),
            Arrangement.spacedBy(12.dp), Alignment.CenterVertically
        ) {
            Icon(FOLDER, null, Modifier.size(21.dp), color)
            Text(label, color = color, fontSize = 16.sp, lineHeight = 21.sp, fontWeight = if (selected) FontWeight.Bold else FontWeight.Medium)
        }
    }
}

/** A search field that stays above the list. The app filters its own list. It does not take focus by itself, so no keyboard jumps up. */
@Composable
fun GoreeSidebarSearch(query: String, onQueryChange: (String) -> Unit, label: String, modifier: Modifier = Modifier) {
    val ink = LocalSidebar.current.ink
    if (LocalSidebar.current.layout == GoreeSidebarLayout.Slim) return
    BasicTextField(
        query, onQueryChange, modifier.fillMaxWidth().padding(horizontal = 14.dp).padding(bottom = 8.dp).semantics { contentDescription = label },
        singleLine = true, textStyle = MaterialTheme.typography.bodyLarge.copy(color = ink.text), cursorBrush = SolidColor(ink.text),
        keyboardOptions = KeyboardOptions(imeAction = ImeAction.Search)
    ) { field ->
        Row(Modifier.clip(CircleShape).background(ink.quiet).heightIn(min = 50.dp).padding(horizontal = 16.dp), Arrangement.spacedBy(10.dp), Alignment.CenterVertically) {
            Icon(SEARCH, null, Modifier.size(21.dp), ink.soft)
            Box(Modifier.weight(1f)) {
                if (query.isEmpty()) Text(label, Modifier.clearAndSetSemantics { }, ink.soft, style = MaterialTheme.typography.bodyLarge)
                field()
            }
        }
    }
}

/** Kept in place under the list, such as Settings. */
@Composable
fun GoreeSidebarEnd(modifier: Modifier = Modifier, content: @Composable ColumnScope.() -> Unit) {
    Column(modifier.fillMaxWidth().padding(start = 12.dp, end = 12.dp, top = 8.dp, bottom = 12.dp)) {
        HorizontalDivider(Modifier.padding(horizontal = 16.dp).padding(bottom = 8.dp), color = LocalSidebar.current.ink.line)
        content()
    }
}

/**
 * One entry in the first of two columns. [icon] is decorative. With [opensPage] it is a place of its own instead of a list
 * beside it, such as Home: choosing it closes the sidebar, and it is never the chosen kind. [modifier] is for the entry, such as a test tag.
 */
data class GoreeSidebarKind(
    val id: String, val label: String, val opensPage: Boolean = false, val modifier: Modifier = Modifier, val icon: @Composable () -> Unit
)

/**
 * Kinds of things in the app's color, and beside them the list of the chosen one. [end] is a place of its own, such as Settings.
 * [foot] stays below the list, and is a piece of its own in separate pieces. [mark] is the shape behind the chosen kind's icon.
 */
@Composable
fun GoreeSidebarColumns(
    kinds: List<GoreeSidebarKind>, selectedId: String, onKindSelected: (String) -> Unit, modifier: Modifier = Modifier,
    end: GoreeSidebarKind? = null, onEnd: () -> Unit = {}, mark: Shape = CircleShape, foot: (@Composable ColumnScope.() -> Unit)? = null,
    content: @Composable ColumnScope.() -> Unit
) {
    require(kinds.isNotEmpty() && kinds.all { it.id.isNotBlank() && it.label.isNotBlank() } && kinds.distinctBy { it.id }.size == kinds.size) { "Kinds need different ids and names" }
    require(kinds.any { it.id == selectedId && !it.opensPage }) { "The chosen kind must be in the list and have a list of its own" }
    val sidebar = LocalSidebar.current
    val state = sidebar.state
    val pieces = sidebar.look == GoreeSidebarLook.Pieces
    val scheme = MaterialTheme.colorScheme
    val colors = if (sidebar.look != GoreeSidebarLook.Soft) sidebar.colors else GoreeSidebarColors(sidebar.ink.quiet, sidebar.ink.text, scheme.primary, scheme.onPrimary)
    DisposableEffect(state, pieces) { state.split = pieces; onDispose { state.split = false } }
    val round = RoundedCornerShape(30.dp)
    Row(modifier.fillMaxHeight(), Arrangement.spacedBy(if (pieces) 8.dp else 0.dp)) {
        Column(
            Modifier.width(railWidth(LocalDensity.current.fontScale)).fillMaxHeight().then(if (pieces) Modifier.shadow(12.dp, round).clip(round) else Modifier)
                .background(colors.container).padding(top = 14.dp, bottom = 12.dp), horizontalAlignment = Alignment.CenterHorizontally
        ) {
            if (sidebar.railOnly) SlimButton(Modifier.padding(bottom = 6.dp))
            Column(Modifier.weight(1f).verticalScroll(rememberScrollState())) {
                kinds.forEach { kind ->
                    Stacked(
                        kind.label, kind.id == selectedId, true, if (kind.opensPage) Role.Button else Role.Tab, colors.content, colors.selected, colors.onSelected,
                        kind.modifier, { if (kind.opensPage) state.close() else state.slim = false; onKindSelected(kind.id) }, mark, kind.icon
                    )
                }
            }
            if (end != null) Stacked(end.label, false, true, Role.Button, colors.content, colors.selected, colors.onSelected, end.modifier, { state.close(); onEnd() }, mark, end.icon)
        }
        if (sidebar.railOnly) return@Row
        Column(Modifier.weight(1f).fillMaxHeight(), Arrangement.spacedBy(if (pieces) 8.dp else 0.dp)) {
            if (pieces) Piece(Modifier.weight(1f).fillMaxWidth(), content) else Column(Modifier.weight(1f).fillMaxWidth(), content = content)
            if (foot != null) if (pieces) Piece(Modifier.fillMaxWidth(), foot) else {
                HorizontalDivider(Modifier.padding(horizontal = 16.dp), color = sidebar.ink.line)
                foot()
            }
        }
    }
}

/** An icon above its name. Only the icon carries the color of the chosen place. */
@Composable
internal fun Stacked(
    label: String, selected: Boolean, enabled: Boolean, role: Role, text: Color, pick: Color, onPick: Color,
    modifier: Modifier, onClick: () -> Unit, mark: Shape = CircleShape, icon: @Composable () -> Unit
) = Column(
    modifier.fillMaxWidth().alpha(if (enabled) 1f else DISABLED).clip(RoundedCornerShape(GeneratedGoreePalettes.radiusMD.dp))
        .then(if (role == Role.Tab) Modifier.selectable(selected, enabled = enabled, role = role, onClick = onClick) else Modifier.clickable(enabled, role = role, onClick = onClick))
        .heightIn(min = 68.dp).padding(2.dp),
    Arrangement.spacedBy(3.dp), Alignment.CenterHorizontally
) {
    Box(Modifier.size(56.dp, 40.dp).background(if (selected) pick else Color.Transparent, mark), Alignment.Center) {
        CompositionLocalProvider(LocalContentColor provides if (selected) onPick else text) { Box(Modifier.size(24.dp), Alignment.Center) { icon() } }
    }
    // One line for each word: a long word gets a little smaller instead of breaking in the middle.
    Text(
        label, color = text, autoSize = TextAutoSize.StepBased(10.sp, 13.sp, 0.5.sp), lineHeight = 17.sp, fontWeight = if (selected) FontWeight.Bold else FontWeight.Medium,
        textAlign = TextAlign.Center, maxLines = label.trim().split(' ').size
    )
}

private val EDGE = 8.dp
private val FREE = 56.dp
private val STEP = 11.dp
private val STAYS = 840.dp
private const val FAST = 1200f
internal const val DISABLED = 0.48f
internal val ROW = RoundedCornerShape(GeneratedGoreePalettes.radiusLG.dp)
private val MENU by lazy { sidebarIcon("M4 7H20M4 12H20M4 17H20") }
private val CLOSE by lazy { sidebarIcon("M5 5L19 19M19 5L5 19") }
private val PLUS by lazy { sidebarIcon("M12 4V20M4 12H20") }
internal val ARROW by lazy { sidebarIcon("M9 6L15 12L9 18", mirrored = true) }
private val FOLDER by lazy { sidebarIcon("M3 6A2 2 0 0 1 5 4H10L12 7H19A2 2 0 0 1 21 9V19A2 2 0 0 1 19 21H5A2 2 0 0 1 3 19Z") }
private val SEARCH by lazy { sidebarIcon("M10.8 4A6.8 6.8 0 1 1 10.8 17.6A6.8 6.8 0 1 1 10.8 4M16 16L21 21") }

/** Line icons on GoreeCloud UI's 24-unit grid. */
internal fun sidebarIcon(path: String, mirrored: Boolean = false): ImageVector =
    ImageVector.Builder(defaultWidth = 24.dp, defaultHeight = 24.dp, viewportWidth = 24f, viewportHeight = 24f, autoMirror = mirrored)
        .addPath(
            PathParser().parsePathString(path).toNodes(), stroke = SolidColor(Color.Black), strokeLineWidth = 1.8f,
            strokeLineCap = StrokeCap.Round, strokeLineJoin = StrokeJoin.Round
        ).build()
