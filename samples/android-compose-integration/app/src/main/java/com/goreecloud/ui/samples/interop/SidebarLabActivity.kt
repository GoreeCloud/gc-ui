package com.goreecloud.ui.samples.interop

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.grid.GridCells
import androidx.compose.foundation.lazy.grid.GridItemSpan
import androidx.compose.foundation.lazy.grid.LazyVerticalGrid
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.unit.Density
import androidx.compose.ui.unit.dp
import com.goreecloud.ui.material3.*

/** Every approved phone sidebar with invented content. Extras: layout, look, mode, aside, tree, open, and font for the size of text, such as 2. */
class SidebarLabActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
        fun pick(name: String) = intent.getStringExtra(name)
        val layout = GoreeSidebarLayout.entries.find { it.name.equals(pick("layout"), true) } ?: GoreeSidebarLayout.Tall
        val look = GoreeSidebarLook.entries.find { it.name.equals(pick("look"), true) } ?: GoreeSidebarLook.Glass
        setContent {
            val accent = when (layout) { GoreeSidebarLayout.Columns -> GoreeAccent.Moss; GoreeSidebarLayout.Slim -> GoreeAccent.Ember; GoreeSidebarLayout.Low -> GoreeAccent.Iris; else -> GoreeAccent.Lagoon }
            GoreeCloudExpressiveTheme(pick("mode")?.equals("dark") ?: isSystemInDarkTheme(), accent) {
                val now = LocalDensity.current
                CompositionLocalProvider(LocalDensity provides Density(now.density, pick("font")?.toFloatOrNull() ?: now.fontScale)) {
                    Lab(layout, look, pick("aside") == "yes", pick("open") == "yes", pick("tree") == "yes")
                }
            }
        }
    }
}

@Composable
private fun Lab(layout: GoreeSidebarLayout, look: GoreeSidebarLook, aside: Boolean, open: Boolean, tree: Boolean) {
    val state = rememberGoreeSidebarState(open)
    var here by rememberSaveable { mutableStateOf("Inbox") }
    var bar by rememberSaveable { mutableStateOf("Home") }
    GoreeSidebar(state, "Sample", layout = layout, look = look, pageAside = aside, sidebar = {
        when (layout) {
            GoreeSidebarLayout.Columns -> Columns(here) { here = it }
            GoreeSidebarLayout.Slim -> {
                GoreeSidebarHeader("Files", icon = { Mark(48) })
                GoreeSidebarList { items(6) { Place(listOf("Recent", "Images", "Videos", "Documents", "Downloads", "Phone")[it], here, it == 0) { p -> here = p } } }
                GoreeSidebarEnd { Place("Settings", here) { here = it } }
            }
            else -> {
                GoreeSidebarHeader(if (tree) "Files" else "Mail", detail = if (tree) "On your server" else "you@example.com", icon = { Mark(44) }, artwork = { Letter() })
                if (tree) Tree(here) { here = it } else GoreeSidebarList {
                    val names = listOf("Inbox", "Starred", "Sent", "Drafts", "Archive", "Trash")
                    items(names.size) { Place(names[it], here, it == 0, if (it == 0) "12" else if (it == 3) "3" else null) { p -> here = p } }
                    item { GoreeSidebarSection("Folders", addLabel = "New folder") }
                    items(if (layout == GoreeSidebarLayout.Low) 1 else 3) { Place(listOf("Receipts", "School", "Travel")[it], here) { p -> here = p } }
                }
                GoreeSidebarEnd { Place("Settings", here) { here = it } }
            }
        }
    }) {
        Scaffold(containerColor = GoreeCloudTheme.colors.canvas, bottomBar = {
            if (layout == GoreeSidebarLayout.Low) GoreeSidebarBar(state, listOf("Home", "Logins", "Send").map { GoreeDestination(it, it) { Dot() } }, bar, { bar = it })
        }) { padding ->
            LazyVerticalGrid(GridCells.Fixed(2), Modifier.fillMaxSize(), contentPadding = PaddingValues(16.dp, padding.calculateTopPadding() + 8.dp, 16.dp, padding.calculateBottomPadding() + 16.dp),
                verticalArrangement = Arrangement.spacedBy(10.dp), horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                item(span = { GridItemSpan(maxLineSpan) }) {
                    Row(Modifier.padding(bottom = 8.dp), Arrangement.spacedBy(12.dp), Alignment.CenterVertically) {
                        if (layout != GoreeSidebarLayout.Low) GoreeSidebarButton(state)
                        Text(here, style = MaterialTheme.typography.headlineMedium, color = MaterialTheme.colorScheme.onSurface)
                    }
                }
                items(24) { Photo(it) }
            }
        }
    }
}

@Composable
private fun Place(name: String, here: String, first: Boolean = false, count: String? = null, go: (String) -> Unit) =
    GoreeSidebarItem(name, { go(name) }, selected = here == name || first && here == "Inbox" && name != "Settings", count = count) { Dot() }

@Composable
private fun ColumnScope.Tree(here: String, go: (String) -> Unit) {
    var open by rememberSaveable { mutableStateOf("Documents,House plans") }
    @Composable fun Folder(name: String, depth: Int, more: Boolean) = GoreeSidebarFolder(
        name, { go(name) }, depth = depth, expanded = if (more) name in open.split(",") else null,
        onExpand = { on -> open = open.split(",").filter { it != name }.plus(if (on) listOf(name) else emptyList()).joinToString(",") }, selected = here == name || here == "Inbox" && name == "House plans"
    )
    GoreeSidebarList {
        item { Place("Recent", here) { go(it) } }
        item { GoreeSidebarSection("Folders", addLabel = "New folder") }
        item { Folder("Documents", 0, true) }
        if ("Documents" in open) {
            item { Folder("House plans", 1, true) }
            if ("House plans" in open) { item { Folder("Garden", 2, false) }; item { Folder("Kitchen", 2, false) } }
            item { Folder("Taxes", 1, false) }
        }
        item { Folder("Pictures", 0, false) }
    }
}

@Composable
private fun Columns(here: String, go: (String) -> Unit) {
    var kind by rememberSaveable { mutableStateOf("Chats") }
    GoreeSidebarColumns(listOf("Chats", "Projects", "Files", "Scheduled").map { GoreeSidebarKind(it, it, opensPage = it == "Scheduled") { Dot() } }, kind,
        { if (it == "Scheduled") go(it) else kind = it }, end = GoreeSidebarKind("Settings", "Settings") { Dot() }, onEnd = { go("Settings") }) {
        GoreeSidebarHeader(kind)
        val names = mapOf("Chats" to listOf("Trip to the coast", "What to plant in February", "Fix a squeaky door", "Compare two bikes"), "Projects" to listOf("Garden", "House")).getOrDefault(kind, listOf("Seed list"))
        GoreeSidebarList {
            item { GoreeSidebarSection("Recent") }
            items(names.size) { GoreeSidebarItem(names[it], { go(names[it]) }, selected = names[it] == here || here == "Inbox" && it == 1, detail = "Yesterday") }
        }
    }
}

@Composable private fun Dot() { val color = LocalContentColor.current; Canvas(Modifier.size(20.dp)) { drawCircle(color, size.minDimension * 0.36f, style = Stroke(1.8.dp.toPx())) } }
@Composable private fun Mark(side: Int) = MaterialTheme.colorScheme.run { Canvas(Modifier.size(side.dp).clip(RoundedCornerShape(12.dp)).background(primary)) { drawCircle(onPrimary, size.minDimension * 0.24f, style = Stroke(4.dp.toPx())) } }
@Composable private fun Letter() = Canvas(Modifier.size(150.dp, 92.dp)) {
    drawRoundRect(Color(0xFFFFE1D4), Offset(0f, size.height * 0.4f), Size(size.width * 1.2f, size.height), CornerRadius(20f))
    drawRoundRect(Color.White, Offset(size.width * 0.3f, 0f), Size(size.width * 0.5f, size.height * 0.8f), CornerRadius(16f))
}
private val tones = listOf(0xFF2F6FDB to 0xFF1F8A66, 0xFFE8906A to 0xFF76270F, 0xFF3D5A80 to 0xFFFFC958, 0xFF1F8A66 to 0xFFD7F3DF)
@Composable private fun Photo(i: Int) = Canvas(Modifier.fillMaxWidth().aspectRatio(1f).clip(RoundedCornerShape(22.dp)).background(Color(tones[i % 4].first))) { drawCircle(Color(tones[i % 4].second), size.minDimension * 0.3f, Offset(size.width * 0.4f, size.height * 0.45f)) }
