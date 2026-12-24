package com.goreecloud.ui.samples.interop

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.compose.foundation.background
import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.foundation.layout.calculateEndPadding
import androidx.compose.foundation.layout.calculateStartPadding
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.grid.GridCells
import androidx.compose.foundation.lazy.grid.GridItemSpan
import androidx.compose.foundation.lazy.grid.LazyVerticalGrid
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.unit.dp
import com.goreecloud.ui.material3.GoreeAccent
import com.goreecloud.ui.material3.GoreeCloudExpressiveTheme
import com.goreecloud.ui.material3.GoreeDestination
import com.goreecloud.ui.material3.GoreeEdgeToEdgeNavigation
import com.goreecloud.ui.material3.GoreeExpressiveBottomSheet
import com.goreecloud.ui.material3.GoreeExpressiveDialog
import com.goreecloud.ui.material3.GoreeExpressiveMenu
import com.goreecloud.ui.material3.GoreeFrostedGlass
import com.goreecloud.ui.material3.GoreeFrostedGlassChoice
import com.goreecloud.ui.material3.GoreeFrostedGlassSetting
import com.goreecloud.ui.material3.GoreeMenuAction
import com.goreecloud.ui.material3.GoreeSettingsAction

/** Shows the shared frosted glass switch over invented pictures. Nothing here is a real photo. */
class FrostedGlassLabActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
        val dark = intent.getStringExtra("mode")
        setContent { FrostedGlassLab(dark?.equals("dark") ?: isSystemInDarkTheme()) }
    }
}

private val pictures = listOf(
    0xFFF2994A to 0xFFEB5757, 0xFF2D9CDB to 0xFF6FCF97, 0xFF9B51E0 to 0xFFF2C94C, 0xFF219653 to 0xFFF2F2F2,
    0xFFEB5757 to 0xFF2F80ED, 0xFF111111 to 0xFFF2C94C, 0xFF56CCF2 to 0xFFBB6BD9, 0xFFF2F2F2 to 0xFF333333
).map { (first, second) -> Color(first) to Color(second) }

@Composable
private fun FrostedGlassLab(dark: Boolean) {
    val context = LocalContext.current
    val glass = remember { GoreeFrostedGlassChoice.load(context) }
    var page by rememberSaveable { mutableStateOf("photos") }
    val pages = listOf("photos" to "Photos", "albums" to "Albums", "settings" to "Settings")
    GoreeCloudExpressiveTheme(darkTheme = dark, accent = GoreeAccent.Lagoon) {
        GoreeFrostedGlass(glass.isOn) {
            GoreeEdgeToEdgeNavigation(
                destinations = pages.map { (id, label) -> GoreeDestination(id, label) { Text(label.take(1)) } },
                selectedId = page,
                onDestinationSelected = { page = it }
            ) { padding ->
                if (page == "settings") Settings(glass, padding) else Photos(page, padding)
            }
        }
    }
}

@Composable
private fun Settings(glass: GoreeFrostedGlassChoice, padding: PaddingValues) {
    Column(Modifier.fillMaxSize().verticalScroll(rememberScrollState()).padding(padding).padding(24.dp)) {
        Text("Settings", Modifier.padding(bottom = 16.dp), MaterialTheme.colorScheme.onSurface, style = MaterialTheme.typography.headlineLarge)
        GoreeFrostedGlassSetting(glass)
        pictures.forEach { Picture(it, Modifier.padding(top = 16.dp).fillMaxWidth().aspectRatio(2.4f)) }
    }
}

@Composable
private fun Photos(page: String, padding: PaddingValues) {
    val direction = LocalLayoutDirection.current
    LazyVerticalGrid(
        GridCells.Fixed(if (page == "photos") 2 else 3), Modifier.fillMaxSize(),
        contentPadding = PaddingValues(
            padding.calculateStartPadding(direction) + 16.dp, padding.calculateTopPadding() + 16.dp,
            padding.calculateEndPadding(direction) + 16.dp, padding.calculateBottomPadding() + 16.dp
        ),
        verticalArrangement = Arrangement.spacedBy(8.dp), horizontalArrangement = Arrangement.spacedBy(8.dp)
    ) {
        item(span = { GridItemSpan(maxLineSpan) }) {
            Column(Modifier.padding(bottom = 8.dp)) {
                Text(if (page == "photos") "Photos" else "Albums", color = MaterialTheme.colorScheme.onSurface, style = MaterialTheme.typography.headlineLarge)
                Overlays()
            }
        }
        items(40) { Picture(pictures[it % pictures.size], Modifier.aspectRatio(1f)) }
    }
}

/** One of each window that can be glass: a menu, a question and a sheet. Their actions do nothing. */
@Composable
private fun Overlays() {
    var open by rememberSaveable { mutableStateOf("") }
    val close = { open = "" }
    val actions = listOf(
        GoreeMenuAction("share", "Share"), GoreeMenuAction("album", "Add to album"),
        GoreeMenuAction("hide", "Hide", enabled = false), GoreeMenuAction("trash", "Move to Trash", destructive = true)
    )
    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
        Box {
            TextButton({ open = "menu" }) { Text("Menu") }
            GoreeExpressiveMenu(open == "menu", actions, close, {})
        }
        TextButton({ open = "question" }) { Text("Question") }
        TextButton({ open = "sheet" }) { Text("Sheet") }
    }
    if (open == "question") {
        GoreeExpressiveDialog("Move to Trash?", "Move to Trash", close, "Cancel", close, destructive = true) {
            Text("You can bring this photo back for 30 days.")
        }
    }
    if (open == "sheet") {
        GoreeExpressiveBottomSheet("Photo", "Close", close) {
            actions.forEach { GoreeSettingsAction(it.label, close, enabled = it.enabled) }
        }
    }
}

@Composable
private fun Picture(colors: Pair<Color, Color>, modifier: Modifier) {
    val (first, second) = colors
    Box(
        modifier.clip(RoundedCornerShape(18.dp)).background(Brush.linearGradient(listOf(first, second)))
            .drawBehind { drawCircle(second, size.minDimension * 0.28f, Offset(size.width * 0.4f, size.height * 0.35f)) }
    )
}
