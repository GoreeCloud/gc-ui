package com.goreecloud.ui.material3

import android.app.UiModeManager
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.content.SharedPreferences
import android.os.Build
import android.os.PowerManager
import android.view.View
import android.view.accessibility.AccessibilityManager
import androidx.annotation.RequiresApi
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.selection.toggleable
import androidx.compose.material3.ColorScheme
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Switch
import androidx.compose.material3.Text
import androidx.compose.material3.surfaceColorAtElevation
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.Immutable
import androidx.compose.runtime.Stable
import androidx.compose.runtime.compositionLocalOf
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.runtime.withFrameNanos
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.composed
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.draw.drawWithContent
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.BlurEffect
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.ColorFilter
import androidx.compose.ui.graphics.ColorMatrix
import androidx.compose.ui.graphics.Shape
import androidx.compose.ui.graphics.TileMode
import androidx.compose.ui.graphics.drawscope.DrawScope
import androidx.compose.ui.graphics.drawscope.translate
import androidx.compose.ui.graphics.layer.GraphicsLayer
import androidx.compose.ui.graphics.layer.drawLayer
import androidx.compose.ui.graphics.rememberGraphicsLayer
import androidx.compose.ui.layout.LayoutCoordinates
import androidx.compose.ui.layout.onGloballyPositioned
import androidx.compose.ui.layout.positionInWindow
import androidx.compose.ui.layout.positionOnScreen
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalView
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.IntSize
import androidx.compose.ui.unit.dp
import kotlin.math.ceil

/** How much of the page shows through. Both keep text at 4.5:1 contrast or better, whatever is behind the glass. */
enum class GoreeGlassDensity(internal val solidPart: Float, internal val tone: Dp) {
    /** For bars. Use only full-strength text and icons on it, which [GoreeGlassSurface] does by default. */
    Bar(0.72f, 3.dp),
    /** For menus and panels that also hold softer or colored text, so without the light tint that bars have. */
    Panel(0.88f, 0.dp)
}

/** The page behind the glass, and where it sits on the screen. Menus and dialogs are windows of their own. */
@Stable
internal class GlassPage(val picture: GraphicsLayer) {
    var position by mutableStateOf<Offset?>(null)
}

@Stable
internal class GlassScene {
    var page by mutableStateOf<GlassPage?>(null)
}

private val LocalGlassScene = compositionLocalOf<GlassScene?> { null }

/** What the app said about glass. Null when it said nothing. */
private val LocalGlassChoice = compositionLocalOf<Boolean?> { null }

/** Also set inside the page: a menu or dialog opened there is a separate window, so it can show the page behind it. */
private val LocalWindowGlassScene = compositionLocalOf<GlassScene?> { null }

/**
 * Turns frosted glass on for everything inside. Put it directly inside [GoreeCloudExpressiveTheme], and wrap the
 * page that scrolls behind the bars in [GoreeBehindGlass]. Bars, [GoreeGlassSurface], [GoreeExpressiveMenu],
 * [GoreeExpressiveDialog] and [GoreeExpressiveBottomSheet] then blur that page.
 *
 * They stay solid when [enabled] is false, before Android 12, in battery saver, and when the person asks Android
 * for more contrast.
 */
@Composable
fun GoreeFrostedGlass(enabled: Boolean, content: @Composable () -> Unit) {
    val allowed = rememberGlassAllowed()
    val scene = remember { GlassScene() }
    val shown = scene.takeIf { enabled && allowed }
    CompositionLocalProvider(
        LocalGlassScene provides shown, LocalWindowGlassScene provides shown, LocalGlassChoice provides enabled, content = content
    )
}

/** The page that glass shows through. Glass inside the page itself stays solid. */
@Composable
fun GoreeBehindGlass(modifier: Modifier = Modifier, content: @Composable () -> Unit) {
    Box(modifier.then(watched(LocalGlassScene.current)), propagateMinConstraints = true) {
        CompositionLocalProvider(LocalGlassScene provides null, content = content)
    }
}

/** Keeps a picture of what is drawn here, for the glass of [scene]. */
@Composable
private fun watched(scene: GlassScene?): Modifier {
    if (scene == null) return Modifier
    val picture = rememberGraphicsLayer()
    val page = remember(picture) { GlassPage(picture) }
    DisposableEffect(scene, page) {
        scene.page = page
        onDispose { if (scene.page === page) scene.page = null }
    }
    return Modifier.onGloballyPositioned { page.position = it.positionOnScreen() }.drawWithContent {
        picture.record { this@drawWithContent.drawContent() }
        drawLayer(picture)
    }
}

/** A sidebar is glass by default, so it has a scene of its own. Null when it has to stay solid. */
@Composable
internal fun rememberSidebarGlass(wanted: Boolean): GlassScene? {
    val allowed = rememberGlassAllowed()
    val scene = remember { GlassScene() }
    return scene.takeIf { wanted && allowed && LocalGlassChoice.current != false }
}

/** The page behind a sidebar. Bars and menus inside it keep the app's own glass. */
@Composable
internal fun SidebarPage(scene: GlassScene?, content: @Composable () -> Unit) =
    Box(Modifier.fillMaxSize().then(watched(scene)), propagateMinConstraints = true) { content() }

@Composable
internal fun SidebarGlass(scene: GlassScene?, shape: Shape, modifier: Modifier = Modifier, solid: Color = Color.Unspecified, content: @Composable () -> Unit) {
    val outside = LocalGlassScene.current
    CompositionLocalProvider(LocalGlassScene provides scene) {
        GlassSurface(modifier, shape, GoreeGlassDensity.Panel, 12.dp, solid) {
            CompositionLocalProvider(LocalGlassScene provides outside, content = content)
        }
    }
}

/**
 * A floating surface that becomes frosted glass inside [GoreeFrostedGlass], and is solid everywhere else.
 * Keep pages, forms and long text on normal surfaces.
 */
@Composable
fun GoreeGlassSurface(
    modifier: Modifier = Modifier,
    shape: Shape = MaterialTheme.shapes.large,
    density: GoreeGlassDensity = GoreeGlassDensity.Panel,
    shadowElevation: Dp = 3.dp,
    content: @Composable () -> Unit
) = GlassSurface(modifier, shape, density, shadowElevation, Color.Unspecified, content)

/** [solid] is an app's own ground in place of the shared one. */
@Composable
private fun GlassSurface(modifier: Modifier, shape: Shape, density: GoreeGlassDensity, shadowElevation: Dp, solid: Color, content: @Composable () -> Unit) {
    val page = LocalGlassScene.current?.page
    val colors = MaterialTheme.colorScheme
    val lens = if (solid == Color.Unspecified) GoreeCloudTheme.colors.lensSolid else solid
    Surface(
        modifier = modifier,
        shape = shape,
        color = if (page == null) lens else Color.Transparent,
        contentColor = colors.onSurface,
        tonalElevation = density.tone,
        shadowElevation = shadowElevation,
        border = if (page == null) null else BorderStroke(1.dp, colors.outlineVariant.copy(alpha = 0.6f))
    ) {
        Box(propagateMinConstraints = true) {
            if (page != null) {
                Spacer(Modifier.matchParentSize().frosted(page, GoreeCloudTheme.colors.canvas, glassColor(colors, lens, density), density))
            }
            content()
        }
    }
}

/** Surface tints a plain surface color at some height. The glass gets the same tint. */
internal fun glassColor(colors: ColorScheme, lens: Color, density: GoreeGlassDensity) =
    if (lens == colors.surface) colors.surfaceColorAtElevation(density.tone) else lens

@Composable
private fun Modifier.frosted(page: GlassPage, canvas: Color, solid: Color, density: GoreeGlassDensity): Modifier {
    val blurred = rememberGraphicsLayer()
    var here by remember { mutableStateOf(Offset.Zero) }
    return onGloballyPositioned { here = it.positionOnScreen() }
        .drawBehind { drawGlass(page, blurred, here, Offset.Zero, size, canvas, solid, density) }
}

/** Draws the glass over the area from [corner] with this [area]. [here] is where this drawing starts on the screen. */
private fun DrawScope.drawGlass(
    page: GlassPage, blurred: GraphicsLayer, here: Offset, corner: Offset, area: Size,
    canvas: Color, solid: Color, density: GoreeGlassDensity
) {
    // The sharp page can already be on screen underneath, so cover it first.
    drawRect(canvas, corner, area)
    page.position?.let { from ->
        val radius = BLUR_RADIUS.toPx()
        // Blur a little beyond the edges, so the rim does not fade.
        val spread = ceil(radius).toInt()
        val shift = from - here - corner
        blurred.renderEffect = BlurEffect(radius, radius, TileMode.Decal)
        blurred.colorFilter = RICHER_COLORS
        blurred.record(size = IntSize(ceil(area.width).toInt() + 2 * spread, ceil(area.height).toInt() + 2 * spread)) {
            translate(shift.x + spread, shift.y + spread) { drawLayer(page.picture) }
        }
        translate(corner.x - spread, corner.y - spread) { drawLayer(blurred) }
    }
    drawRect(solid.copy(alpha = density.solidPart), corner, area)
}

/** Which part of its own window the glass covers. */
private enum class GlassFrame { Window, Panel, EverythingBehind }

/** Glass for a menu, dialog or sheet. Null when it has to stay solid. */
internal class WindowGlass(
    /** For a menu, which fills its own small window. Unlike the menu, it does not move while the menu opens. */
    val menu: Modifier,
    /** For the outer box of a dialog, after it is cut to shape. */
    val panel: Modifier,
    /** For one small part inside a surface that is cut to shape itself. It reaches over the whole window. */
    val everythingBehind: Modifier,
    val rim: BorderStroke
)

@Composable
internal fun windowGlass(): WindowGlass? {
    val page = LocalWindowGlassScene.current?.page ?: return null
    val colors = MaterialTheme.colorScheme
    val canvas = GoreeCloudTheme.colors.canvas
    val solid = glassColor(colors, GoreeCloudTheme.colors.lensSolid, GoreeGlassDensity.Panel)
    fun glass(frame: GlassFrame) = Modifier.frostedWindow(page, canvas, solid, frame)
    return WindowGlass(
        glass(GlassFrame.Window), glass(GlassFrame.Panel), glass(GlassFrame.EverythingBehind),
        BorderStroke(1.dp, colors.outlineVariant.copy(alpha = 0.6f))
    )
}

/** Composed where it is used, so [LocalView] is the menu's or dialog's own window. */
private fun Modifier.frostedWindow(page: GlassPage, canvas: Color, solid: Color, frame: GlassFrame): Modifier = composed {
    val view = LocalView.current
    val blurred = rememberGraphicsLayer()
    val placed = remember { arrayOfNulls<LayoutCoordinates>(1) }
    var here by remember { mutableStateOf(Offset.Zero) }
    var corner by remember { mutableStateOf(Offset.Zero) }
    val measure = {
        placed[0]?.takeIf { it.isAttached }?.let {
            here = if (frame == GlassFrame.Window) view.onScreen() else it.positionOnScreen()
            if (frame == GlassFrame.EverythingBehind) corner = -it.positionInWindow()
        }
    }
    // Android can still move a new window into place during its first frames.
    LaunchedEffect(view) { repeat(SETTLING_FRAMES) { withFrameNanos { }; measure() } }
    onGloballyPositioned { placed[0] = it; measure() }.drawBehind {
        val area = if (frame == GlassFrame.EverythingBehind) view.rootView.run { Size(width.toFloat(), height.toFloat()) } else size
        drawGlass(page, blurred, here, corner, area, canvas, solid, GoreeGlassDensity.Panel)
    }
}

private fun View.onScreen() = IntArray(2).also(::getLocationOnScreen).let { Offset(it[0].toFloat(), it[1].toFloat()) }

private const val SETTLING_FRAMES = 30

private val BLUR_RADIUS = 24.dp
private val RICHER_COLORS = ColorFilter.colorMatrix(ColorMatrix().apply { setToSaturation(1.5f) })

/** Android 12 is the first version that can blur part of an app. */
internal fun glassAllowed(version: Int, savingBattery: Boolean, contrast: Float, highContrastText: Boolean) =
    version >= Build.VERSION_CODES.S && !savingBattery && contrast <= 0f && !highContrastText

@Composable
private fun rememberGlassAllowed(): Boolean {
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.S) return false
    val context = LocalContext.current
    var allowed by remember(context) { mutableStateOf(context.allowsGlass()) }
    DisposableEffect(context) {
        val check = { allowed = context.allowsGlass() }
        val battery = object : BroadcastReceiver() {
            override fun onReceive(context: Context, intent: Intent) = check()
        }
        context.registerReceiver(battery, IntentFilter(PowerManager.ACTION_POWER_SAVE_MODE_CHANGED))
        val contrast = if (Build.VERSION.SDK_INT >= 34) watchContrast(context, check) else null
        val text = if (Build.VERSION.SDK_INT >= 36) watchHighContrastText(context, check) else null
        check()
        onDispose {
            context.unregisterReceiver(battery)
            contrast?.close()
            text?.close()
        }
    }
    return allowed
}

private fun Context.allowsGlass() = glassAllowed(
    version = Build.VERSION.SDK_INT,
    savingBattery = getSystemService(PowerManager::class.java)?.isPowerSaveMode == true,
    contrast = if (Build.VERSION.SDK_INT >= 34) getSystemService(UiModeManager::class.java)?.contrast ?: 0f else 0f,
    highContrastText = Build.VERSION.SDK_INT >= 36 &&
        getSystemService(AccessibilityManager::class.java)?.isHighContrastTextEnabled == true
)

@RequiresApi(34)
private fun watchContrast(context: Context, onChange: () -> Unit): AutoCloseable? {
    val manager = context.getSystemService(UiModeManager::class.java) ?: return null
    val listener = UiModeManager.ContrastChangeListener { onChange() }
    manager.addContrastChangeListener(context.mainExecutor, listener)
    return AutoCloseable { manager.removeContrastChangeListener(listener) }
}

@RequiresApi(36)
private fun watchHighContrastText(context: Context, onChange: () -> Unit): AutoCloseable? {
    val manager = context.getSystemService(AccessibilityManager::class.java) ?: return null
    val listener = AccessibilityManager.HighContrastTextStateChangeListener { onChange() }
    manager.addHighContrastTextStateChangeListener(context.mainExecutor, listener)
    return AutoCloseable { manager.removeHighContrastTextStateChangeListener(listener) }
}

/** The person's own choice for this app, kept on the device. Create it once and pass [isOn] to [GoreeFrostedGlass]. */
@Stable
class GoreeFrostedGlassChoice private constructor(private val preferences: SharedPreferences, startsOn: Boolean) {
    var isOn by mutableStateOf(readGlassChoice(preferences.all, startsOn))
        private set

    fun choose(on: Boolean) {
        isOn = on
        preferences.edit().putBoolean(SAVED_GLASS, on).apply()
    }

    companion object {
        /** @param startsOn what the app shows until the person makes a choice. */
        fun load(
            context: Context,
            startsOn: Boolean = false,
            preferences: SharedPreferences =
                context.applicationContext.getSharedPreferences("goree_frosted_glass", Context.MODE_PRIVATE)
        ): GoreeFrostedGlassChoice = GoreeFrostedGlassChoice(preferences, startsOn)
    }
}

private const val SAVED_GLASS = "on"

/** A value that cannot be read counts as no choice. */
internal fun readGlassChoice(stored: Map<String, *>, startsOn: Boolean) = stored[SAVED_GLASS] as? Boolean ?: startsOn

/** Text of the setting. Translate all of it together. */
@Immutable
data class GoreeFrostedGlassText(
    val title: String = "Frosted glass",
    val detail: String = "Floating bars, menus and dialogs let a soft blur of the page through.",
    val solidNow: String = "Solid for now, because battery saver or higher contrast is on.",
    val notOnThisVersion: String = "Needs Android 12 or later."
)

/** The on and off switch for the app's settings screen. */
@Composable
fun GoreeFrostedGlassSetting(
    choice: GoreeFrostedGlassChoice,
    modifier: Modifier = Modifier,
    text: GoreeFrostedGlassText = GoreeFrostedGlassText()
) {
    val possible = Build.VERSION.SDK_INT >= Build.VERSION_CODES.S
    val allowed = rememberGlassAllowed()
    Row(
        modifier.fillMaxWidth().heightIn(min = 56.dp)
            .toggleable(choice.isOn && possible, enabled = possible, role = Role.Switch, onValueChange = choice::choose)
            .padding(vertical = 8.dp),
        verticalAlignment = Alignment.CenterVertically
    ) {
        Column(Modifier.weight(1f)) {
            Text(text.title, style = MaterialTheme.typography.bodyLarge)
            Text(
                if (!possible) text.notOnThisVersion else if (choice.isOn && !allowed) text.solidNow else text.detail,
                color = MaterialTheme.colorScheme.onSurfaceVariant, style = MaterialTheme.typography.bodyMedium
            )
        }
        Spacer(Modifier.width(12.dp))
        Switch(choice.isOn && possible, onCheckedChange = null, enabled = possible)
    }
}
