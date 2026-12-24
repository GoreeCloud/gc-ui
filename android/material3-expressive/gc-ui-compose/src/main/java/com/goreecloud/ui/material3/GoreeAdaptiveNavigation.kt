package com.goreecloud.ui.material3

import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.*
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp

enum class GoreeNavigationLayout { Bottom, Rail }

/**
 * Uses available window bounds, not device identity or orientation.
 * Host can prefer the bottom bar for a constrained pane or fold posture.
 * The thresholds are initial GC UI layout candidates, not device certification.
 */
fun goreeNavigationLayout(
    width: Dp,
    height: Dp,
    fontScale: Float = 1f,
    preferBottom: Boolean = false
): GoreeNavigationLayout {
    require(!width.value.isNaN() && width >= 0.dp)
    require(!height.value.isNaN() && height >= 0.dp)
    require(fontScale.isFinite() && fontScale > 0f)
    return if (!preferBottom && width.value.isFinite() && height.value.isFinite() &&
        width >= 600.dp && height >= 600.dp && fontScale <= 1.3f
    ) GoreeNavigationLayout.Rail else GoreeNavigationLayout.Bottom
}

/**
 * Single destination state and one navigation surface at a time.
 * The host owns routing and fold/hinge avoidance; supply pane bounds through
 * the modifier/parent and set preferBottom where appropriate. Content receives
 * an already inset workspace and should not reapply Scaffold padding.
 */
@Composable
fun GoreeAdaptiveNavigation(
    destinations: List<GoreeDestination>,
    selectedId: String,
    onDestinationSelected: (String) -> Unit,
    modifier: Modifier = Modifier,
    preferBottom: Boolean = false,
    content: @Composable () -> Unit
) = AdaptiveNavigation(destinations, selectedId, onDestinationSelected, modifier, preferBottom) { layout, insets ->
    Row(Modifier.fillMaxSize().padding(insets).consumeWindowInsets(insets)) {
        if (layout == GoreeNavigationLayout.Rail) {
            GoreeFloatingNavigationRail(destinations, selectedId, onDestinationSelected)
        }
        Box(Modifier.weight(1f).fillMaxHeight()) { content() }
    }
}

/**
 * Like [GoreeAdaptiveNavigation], but the page also fills the space behind the floating bar, so it shows through
 * frosted glass. Give the padding that [content] receives to the page's own list or scrolling column as its
 * content padding. Then nothing stays hidden behind the bar.
 */
@Composable
fun GoreeEdgeToEdgeNavigation(
    destinations: List<GoreeDestination>,
    selectedId: String,
    onDestinationSelected: (String) -> Unit,
    modifier: Modifier = Modifier,
    preferBottom: Boolean = false,
    content: @Composable (PaddingValues) -> Unit
) = AdaptiveNavigation(destinations, selectedId, onDestinationSelected, modifier, preferBottom) { layout, insets ->
    if (layout == GoreeNavigationLayout.Bottom) {
        GoreeBehindGlass(Modifier.fillMaxSize().consumeWindowInsets(insets)) { content(insets) }
    } else {
        Row(Modifier.fillMaxSize().padding(insets).consumeWindowInsets(insets)) {
            GoreeFloatingNavigationRail(destinations, selectedId, onDestinationSelected)
            GoreeBehindGlass(Modifier.weight(1f).fillMaxHeight()) { content(PaddingValues(0.dp)) }
        }
    }
}

@Composable
private fun AdaptiveNavigation(
    destinations: List<GoreeDestination>,
    selectedId: String,
    onDestinationSelected: (String) -> Unit,
    modifier: Modifier,
    preferBottom: Boolean,
    page: @Composable (GoreeNavigationLayout, PaddingValues) -> Unit
) {
    require(destinations.size in 3..5)
    require(destinations.all { it.id.isNotBlank() && it.label.isNotBlank() })
    require(destinations.map { it.id }.distinct().size == destinations.size)
    require(destinations.any { it.id == selectedId })
    val fontScale = LocalDensity.current.fontScale
    BoxWithConstraints(modifier.fillMaxSize()) {
        val layout = goreeNavigationLayout(maxWidth, maxHeight, fontScale, preferBottom)
        Scaffold(
            containerColor = GoreeCloudTheme.colors.canvas,
            contentWindowInsets = WindowInsets.safeDrawing,
            bottomBar = {
                if (layout == GoreeNavigationLayout.Bottom) {
                    GoreeFloatingNavigationBar(
                        destinations, selectedId, onDestinationSelected,
                        modifier = Modifier.windowInsetsPadding(
                            WindowInsets.safeDrawing.only(WindowInsetsSides.Horizontal)
                        ).imePadding()
                    )
                }
            }
        ) { insets -> page(layout, insets) }
    }
}

@Composable
private fun GoreeFloatingNavigationRail(
    destinations: List<GoreeDestination>,
    selectedId: String,
    onDestinationSelected: (String) -> Unit
) {
    NavigationRail(
        modifier = Modifier.fillMaxHeight().padding(horizontal = 12.dp, vertical = 8.dp)
            .clip(RoundedCornerShape(26.dp)),
        containerColor = MaterialTheme.colorScheme.surfaceContainer,
        contentColor = MaterialTheme.colorScheme.onSurface,
        windowInsets = WindowInsets(0, 0, 0, 0)
    ) {
        destinations.forEach { destination ->
            NavigationRailItem(
                selected = destination.id == selectedId,
                onClick = { if (destination.id != selectedId) onDestinationSelected(destination.id) },
                icon = destination.icon,
                label = { Text(destination.label) },
                alwaysShowLabel = true
            )
        }
    }
}
