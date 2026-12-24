package com.goreecloud.ui.material3

import android.app.UiModeManager
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.content.SharedPreferences
import android.os.Build
import android.os.PowerManager
import android.view.accessibility.AccessibilityManager
import androidx.annotation.RequiresApi
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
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
import androidx.compose.runtime.Immutable
import androidx.compose.runtime.Stable
import androidx.compose.runtime.compositionLocalOf
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.draw.drawWithContent
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.BlurEffect
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.ColorFilter
import androidx.compose.ui.graphics.ColorMatrix
import androidx.compose.ui.graphics.Shape
import androidx.compose.ui.graphics.TileMode
import androidx.compose.ui.graphics.drawscope.translate
import androidx.compose.ui.graphics.layer.GraphicsLayer
import androidx.compose.ui.graphics.layer.drawLayer
import androidx.compose.ui.graphics.rememberGraphicsLayer
import androidx.compose.ui.layout.onGloballyPositioned
import androidx.compose.ui.layout.positionInWindow
import androidx.compose.ui.platform.LocalContext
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

/** The page behind the glass, and where it sits in the window. */
@Stable
internal class GlassPage(val picture: GraphicsLayer) {
    var position by mutableStateOf<Offset?>(null)
}

@Stable
internal class GlassScene {
    var page by mutableStateOf<GlassPage?>(null)
}

private val LocalGlassScene = compositionLocalOf<GlassScene?> { null }

/**
 * Turns frosted glass on for everything inside. Put it directly inside [GoreeCloudExpressiveTheme], and wrap the
 * page that scrolls behind the bars in [GoreeBehindGlass]. Bars and [GoreeGlassSurface] then blur that page.
 *
 * They stay solid when [enabled] is false, before Android 12, in battery saver, and when the person asks Android
 * for more contrast.
 */
@Composable
fun GoreeFrostedGlass(enabled: Boolean, content: @Composable () -> Unit) {
    val allowed = rememberGlassAllowed()
    val scene = remember { GlassScene() }
    CompositionLocalProvider(LocalGlassScene provides scene.takeIf { enabled && allowed }, content = content)
}

/** The page that glass shows through. Glass inside the page itself stays solid. */
@Composable
fun GoreeBehindGlass(modifier: Modifier = Modifier, content: @Composable () -> Unit) {
    val scene = LocalGlassScene.current
    val watched = if (scene == null) Modifier else {
        val picture = rememberGraphicsLayer()
        val page = remember(picture) { GlassPage(picture) }
        DisposableEffect(scene, page) {
            scene.page = page
            onDispose { if (scene.page === page) scene.page = null }
        }
        Modifier.onGloballyPositioned { page.position = it.positionInWindow() }.drawWithContent {
            picture.record { this@drawWithContent.drawContent() }
            drawLayer(picture)
        }
    }
    Box(modifier.then(watched), propagateMinConstraints = true) {
        CompositionLocalProvider(LocalGlassScene provides null, content = content)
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
) {
    val page = LocalGlassScene.current?.page
    val colors = MaterialTheme.colorScheme
    val lens = GoreeCloudTheme.colors.lensSolid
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
    return onGloballyPositioned { here = it.positionInWindow() }.drawBehind {
        // The sharp page is already on screen underneath, so cover it first.
        drawRect(canvas)
        page.position?.let { from ->
            val radius = BLUR_RADIUS.toPx()
            // Blur a little beyond the edges, so the rim does not fade.
            val spread = ceil(radius).toInt()
            blurred.renderEffect = BlurEffect(radius, radius, TileMode.Decal)
            blurred.colorFilter = RICHER_COLORS
            blurred.record(size = IntSize(ceil(size.width).toInt() + 2 * spread, ceil(size.height).toInt() + 2 * spread)) {
                translate(from.x - here.x + spread, from.y - here.y + spread) { drawLayer(page.picture) }
            }
            translate(-spread.toFloat(), -spread.toFloat()) { drawLayer(blurred) }
        }
        drawRect(solid.copy(alpha = density.solidPart))
    }
}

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
    val detail: String = "Floating bars let a soft blur of the page through.",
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
