package com.goreecloud.ui.material3

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.selection.selectable
import androidx.compose.foundation.selection.selectableGroup
import androidx.compose.foundation.selection.toggleable
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.draw.rotate
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Shape
import androidx.compose.ui.graphics.compositeOver
import androidx.compose.ui.graphics.luminance
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.semantics.*
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp

/** One kind of thing on a tile of its own color. [icon] is decorative. */
data class GoreeSidebarTile(
    val label: String, val onClick: () -> Unit, val detail: String? = null, val selected: Boolean = false,
    val color: Color = Color.Unspecified, val onColor: Color = Color.Unspecified, val modifier: Modifier = Modifier, val icon: @Composable () -> Unit
)

/** Color tiles, two beside each other, and one with very large text. Put them in an item of a [GoreeSidebarList]. */
@Composable
fun GoreeSidebarTiles(tiles: List<GoreeSidebarTile>, modifier: Modifier = Modifier) {
    require(tiles.isNotEmpty() && tiles.all { it.label.isNotBlank() }) { "Tiles need names" }
    val sidebar = LocalSidebar.current
    val ink = sidebar.ink
    if (sidebar.layout == GoreeSidebarLayout.Slim) {
        Column(modifier) { for (tile in tiles) GoreeSidebarItem(tile.label, tile.onClick, tile.modifier, tile.selected, icon = tile.icon) }
        return
    }
    Column(modifier.selectableGroup(), Arrangement.spacedBy(10.dp)) {
        for (pair in tiles.chunked(if (LocalDensity.current.fontScale > 1.5f) 1 else 2)) Row(Modifier.height(IntrinsicSize.Max), Arrangement.spacedBy(10.dp)) {
            for (tile in pair) {
                val ground = if (tile.selected) MaterialTheme.colorScheme.primary else tile.color.takeIf { it != Color.Unspecified } ?: ink.quiet
                val text = if (tile.selected) MaterialTheme.colorScheme.onPrimary else tile.onColor.takeIf { it != Color.Unspecified } ?: ink.text
                Column(
                    tile.modifier.weight(1f).fillMaxHeight().heightIn(min = 104.dp).clip(RoundedCornerShape(26.dp)).background(ground)
                        .selectable(tile.selected, role = Role.Tab) { sidebar.state.close(); tile.onClick() }.padding(14.dp),
                    Arrangement.spacedBy(12.dp, Alignment.CenterVertically)
                ) {
                    CompositionLocalProvider(LocalContentColor provides text) { Box(Modifier.size(26.dp), Alignment.Center) { tile.icon() } }
                    Spacer(Modifier.weight(1f))
                    Column {
                        Text(tile.label, color = text, fontSize = 16.sp, lineHeight = 21.sp, fontWeight = FontWeight.Bold)
                        if (tile.detail != null) Text(tile.detail, color = text, fontSize = 14.sp, lineHeight = 18.sp)
                    }
                }
            }
            if (pair.size == 1 && tiles.size > 1 && LocalDensity.current.fontScale <= 1.5f) Spacer(Modifier.weight(1f))
        }
    }
}

/** A card with places that belong together. Its heading shows and hides them. */
@Composable
fun GoreeSidebarGroup(
    label: String, expanded: Boolean, onExpand: (Boolean) -> Unit, modifier: Modifier = Modifier, count: String? = null,
    showLabel: String = "Show", hideLabel: String = "Hide", content: @Composable ColumnScope.() -> Unit
) {
    require(label.isNotBlank()) { "A group needs a name" }
    val sidebar = LocalSidebar.current
    val ink = sidebar.ink
    if (sidebar.layout == GoreeSidebarLayout.Slim) {
        Column(modifier, content = content)
        return
    }
    DisposableEffect(sidebar.state) { sidebar.state.cards = true; onDispose { sidebar.state.cards = false } }
    val scheme = MaterialTheme.colorScheme
    val card = when {
        sidebar.look == GoreeSidebarLook.Color -> ink.quiet
        sidebar.look == GoreeSidebarLook.Soft -> ink.pick
        scheme.background.luminance() < 0.5f -> scheme.onSurface.copy(alpha = 0.11f).compositeOver(groundColor(sidebar.colors))
        else -> scheme.surface
    }
    // On a card, the chosen place of the soft look needs a color of its own.
    val inside = if (sidebar.look == GoreeSidebarLook.Soft) sidebar.copy(ink = ink.copy(pick = scheme.primary, onPick = scheme.onPrimary)) else sidebar
    Column(modifier.fillMaxWidth().padding(bottom = 8.dp).background(card, RoundedCornerShape(26.dp)).padding(4.dp)) {
        Row(
            Modifier.fillMaxWidth().clip(RoundedCornerShape(22.dp)).clickable(onClickLabel = if (expanded) hideLabel else showLabel, role = Role.Button) { onExpand(!expanded) }
                .semantics { heading(); if (expanded) collapse { onExpand(false); true } else expand { onExpand(true); true } }.heightIn(min = 48.dp).padding(horizontal = 12.dp, vertical = 6.dp),
            Arrangement.spacedBy(8.dp), Alignment.CenterVertically
        ) {
            Text(label, Modifier.weight(1f), ink.text, fontSize = 15.sp, lineHeight = 20.sp, fontWeight = FontWeight.Bold)
            if (count != null) Text(count, color = ink.text, fontSize = 14.sp, fontWeight = FontWeight.Bold)
            Icon(ARROW, null, Modifier.size(19.dp).rotate(if (expanded) 90f else 0f), ink.text)
        }
        if (expanded) CompositionLocalProvider(LocalSidebar provides inside) { content() }
    }
}

/**
 * The header of one level of folders. The app shows one level at a time: this header, and a [GoreeSidebarList] below it.
 * @param depth how many levels are above this one. Their edges show behind the sidebar.
 * @param onBack goes up one level. The back action does that too. Only the first level, with depth 0, has none.
 */
@Composable
fun GoreeSidebarLevel(title: String, depth: Int, onBack: (() -> Unit)?, modifier: Modifier = Modifier, detail: String? = null, backLabel: String = "Back", icon: (@Composable () -> Unit)? = null) {
    require(depth >= 0 && (depth == 0) == (onBack == null)) { "Every level below the first one needs a way back" }
    val state = LocalSidebar.current.state
    val up by rememberUpdatedState(onBack)
    DisposableEffect(state, depth) {
        state.depth = minOf(depth, 2)
        state.goUp = if (depth == 0) null else ({ up?.invoke() })
        onDispose { state.depth = 0; state.goUp = null }
    }
    GoreeSidebarHeader(title, modifier.semantics { liveRegion = LiveRegionMode.Polite }, detail, if (onBack == null) icon else ({
        Box(
            Modifier.minimumInteractiveComponentSize().size(44.dp).clip(CircleShape).background(MaterialTheme.colorScheme.primary)
                .clickable(role = Role.Button) { onBack() }.semantics { contentDescription = backLabel }, Alignment.Center
        ) { Icon(BACK, null, Modifier.size(22.dp), MaterialTheme.colorScheme.onPrimary) }
    }))
}

/** A row that leads one level down. It keeps the sidebar open. */
@Composable
fun GoreeSidebarDeeper(label: String, onClick: () -> Unit, modifier: Modifier = Modifier, detail: String? = null, icon: (@Composable () -> Unit)? = null) {
    val ink = LocalSidebar.current.ink
    Row(
        modifier.fillMaxWidth().clip(ROW).clickable(role = Role.Button, onClick = onClick).heightIn(min = 56.dp).padding(horizontal = 16.dp, vertical = 8.dp),
        Arrangement.spacedBy(14.dp), Alignment.CenterVertically
    ) {
        CompositionLocalProvider(LocalContentColor provides ink.text) { if (icon != null) Box(Modifier.size(22.dp), Alignment.Center) { icon() } }
        Column(Modifier.weight(1f)) {
            Text(label, color = ink.text, fontSize = 16.sp, lineHeight = 21.sp, fontWeight = FontWeight.Medium)
            if (detail != null) Text(detail, color = ink.soft, fontSize = 14.sp, lineHeight = 18.sp)
        }
        Icon(ARROW, null, Modifier.size(19.dp), ink.soft)
    }
}

/** One account or mailbox. Without a [picture], the first letter of its name stands in. */
data class GoreeSidebarAccount(
    val id: String, val name: String, val color: Color = Color.Unspecified, val onColor: Color = Color.White,
    val count: String? = null, val countLabel: String? = null, val picture: (@Composable BoxScope.() -> Unit)? = null
)

/** Accounts beside each other. Choosing one keeps the sidebar open, and the app shows its places below. */
@Composable
fun GoreeSidebarAccounts(accounts: List<GoreeSidebarAccount>, selectedId: String, onAccountSelected: (String) -> Unit, modifier: Modifier = Modifier) {
    require(accounts.isNotEmpty() && accounts.all { it.id.isNotBlank() && it.name.isNotBlank() } && accounts.distinctBy { it.id }.size == accounts.size) { "Accounts need different ids and names" }
    require(accounts.any { it.id == selectedId }) { "The chosen account must be in the list" }
    val ink = LocalSidebar.current.ink
    val scheme = MaterialTheme.colorScheme
    val each = if (LocalDensity.current.fontScale > 1.3f) 2 else 4
    Column(modifier.fillMaxWidth().selectableGroup().padding(start = 12.dp, end = 12.dp, top = 6.dp, bottom = 10.dp), Arrangement.spacedBy(8.dp)) {
        for (row in accounts.chunked(each)) Row(Modifier.fillMaxWidth()) {
            for (account in row) {
                val here = account.id == selectedId
                Column(
                    Modifier.weight(1f).clip(RoundedCornerShape(GeneratedGoreePalettes.radiusMD.dp)).selectable(here, role = Role.Tab) { onAccountSelected(account.id) }.padding(vertical = 6.dp, horizontal = 2.dp),
                    Arrangement.spacedBy(5.dp), Alignment.CenterHorizontally
                ) {
                    Box(Modifier.size(64.dp).then(if (here) Modifier.border(3.dp, scheme.primary, CircleShape) else Modifier), Alignment.Center) {
                        Box(Modifier.size(50.dp).clip(CircleShape).background(account.color.takeIf { it != Color.Unspecified } ?: scheme.primary), Alignment.Center) {
                            if (account.picture != null) account.picture.invoke(this) else Text(
                                account.name.trim().take(1).uppercase(), Modifier.clearAndSetSemantics { }, if (account.color == Color.Unspecified) scheme.onPrimary else account.onColor,
                                fontSize = 20.sp / LocalDensity.current.fontScale.coerceAtLeast(1f), fontWeight = FontWeight.Bold
                            )
                        }
                        if (account.count != null) Text(
                            account.count, Modifier.align(Alignment.TopEnd).background(ink.text, CircleShape).widthIn(min = 22.dp).padding(horizontal = 6.dp)
                                .semantics { contentDescription = account.countLabel ?: account.count },
                            groundColor(LocalSidebar.current.colors), fontSize = 13.sp, lineHeight = 22.sp, fontWeight = FontWeight.Bold, textAlign = TextAlign.Center
                        )
                    }
                    Text(account.name, color = ink.text, fontSize = 13.sp, lineHeight = 17.sp, fontWeight = if (here) FontWeight.Bold else FontWeight.Medium, textAlign = TextAlign.Center)
                }
            }
            repeat(if (accounts.size > each) each - row.size else 0) { Spacer(Modifier.weight(1f)) }
        }
    }
    HorizontalDivider(color = ink.line)
}

/** Filters that belong together. They wrap, and choosing one keeps the sidebar open. */
@Composable
fun GoreeSidebarChoices(modifier: Modifier = Modifier, content: @Composable FlowRowScope.() -> Unit) =
    FlowRow(modifier.fillMaxWidth(), Arrangement.spacedBy(8.dp), Arrangement.spacedBy(8.dp), content = content)

/** One filter that is on or off, with a color of its own when it helps to find it. A check mark shows that it is on. */
@Composable
fun GoreeSidebarChoice(
    label: String, selected: Boolean, onSelectedChange: (Boolean) -> Unit, modifier: Modifier = Modifier, color: Color = Color.Unspecified, onColor: Color = Color.Unspecified
) {
    require(label.isNotBlank()) { "A filter needs a name" }
    val ink = LocalSidebar.current.ink
    val scheme = MaterialTheme.colorScheme
    val text = if (selected) scheme.onPrimary else onColor.takeIf { it != Color.Unspecified } ?: ink.text
    Row(
        modifier.heightIn(min = 48.dp).clip(CircleShape).background(if (selected) scheme.primary else color.takeIf { it != Color.Unspecified } ?: ink.quiet)
            .toggleable(selected, role = Role.Checkbox, onValueChange = onSelectedChange).padding(horizontal = 16.dp, vertical = 6.dp),
        Arrangement.spacedBy(7.dp), Alignment.CenterVertically
    ) {
        if (selected) Icon(CHECK, null, Modifier.size(17.dp), text)
        Text(label, color = text, fontSize = 15.sp, lineHeight = 20.sp, fontWeight = if (selected) FontWeight.Bold else FontWeight.Medium)
    }
}

/** Buttons that stay below the list, such as Clear and Show. They share a row while there is room. */
@Composable
fun GoreeSidebarActions(modifier: Modifier = Modifier, content: @Composable FlowRowScope.() -> Unit) = FlowRow(
    modifier.fillMaxWidth().padding(start = 12.dp, end = 12.dp, top = 8.dp, bottom = 12.dp), Arrangement.spacedBy(8.dp), Arrangement.spacedBy(8.dp), content = content
)

/** A main place in large type. [mark] is the shape beside the chosen one. */
@Composable
fun GoreeSidebarLargeItem(
    label: String, onClick: () -> Unit, modifier: Modifier = Modifier, detail: String? = null, selected: Boolean = false, mark: Shape = CircleShape
) {
    val sidebar = LocalSidebar.current
    val ink = sidebar.ink
    val color = if (!selected) ink.text else if (sidebar.look == GoreeSidebarLook.Color) ink.pick else MaterialTheme.colorScheme.primary
    Column(
        modifier.fillMaxWidth().clip(ROW).selectable(selected, role = Role.Tab) { sidebar.state.close(); onClick() }.heightIn(min = 77.dp).padding(horizontal = 12.dp, vertical = 6.dp),
        Arrangement.Center
    ) {
        Row(horizontalArrangement = Arrangement.spacedBy(13.dp), verticalAlignment = Alignment.CenterVertically) {
            Text(label, Modifier.weight(1f, fill = false), color, fontSize = 32.sp, lineHeight = 37.sp, letterSpacing = (-0.6).sp, fontWeight = FontWeight.Bold)
            if (selected) Box(Modifier.size(15.dp).background(color, mark))
        }
        if (detail != null) Text(detail, color = ink.soft, fontSize = 15.sp, lineHeight = 20.sp)
    }
}

/** The places that matter less than the large ones, in a row below them. */
@Composable
fun GoreeSidebarSmallPlaces(modifier: Modifier = Modifier, content: @Composable FlowRowScope.() -> Unit) =
    FlowRow(modifier.fillMaxWidth().padding(horizontal = 12.dp), Arrangement.SpaceBetween, content = content)

@Composable
fun GoreeSidebarSmallItem(label: String, onClick: () -> Unit, modifier: Modifier = Modifier, icon: @Composable () -> Unit) {
    val sidebar = LocalSidebar.current
    Column(
        modifier.clip(RoundedCornerShape(GeneratedGoreePalettes.radiusMD.dp)).clickable(role = Role.Button) { sidebar.state.close(); onClick() }
            .sizeIn(minWidth = 48.dp, minHeight = 58.dp).padding(horizontal = 2.dp, vertical = 6.dp),
        Arrangement.spacedBy(4.dp, Alignment.CenterVertically), Alignment.CenterHorizontally
    ) {
        CompositionLocalProvider(LocalContentColor provides sidebar.ink.text) { Box(Modifier.size(22.dp), Alignment.Center) { icon() } }
        Text(label, color = sidebar.ink.text, fontSize = 13.sp, lineHeight = 17.sp, fontWeight = FontWeight.Medium, textAlign = TextAlign.Center)
    }
}

/** One thing that is going on, on a card of its own at the top. A tap opens it and closes the sidebar. */
@Composable
fun GoreeSidebarLiveCard(
    title: String, value: String, modifier: Modifier = Modifier, detail: String? = null, progress: Float? = null, onClick: (() -> Unit)? = null,
    container: Color = Color.Unspecified, content: Color = Color.Unspecified, icon: (@Composable () -> Unit)? = null
) {
    require(title.isNotBlank() && value.isNotBlank() && (progress == null || progress in 0f..1f)) { "A live card needs a title, a value and a progress from 0 to 1" }
    val sidebar = LocalSidebar.current
    val ground = container.takeIf { it != Color.Unspecified } ?: sidebar.ink.pick
    val color = content.takeIf { it != Color.Unspecified } ?: sidebar.ink.onPick
    Column(
        modifier.fillMaxWidth().padding(start = 12.dp, end = 12.dp, bottom = 10.dp).clip(RoundedCornerShape(26.dp)).background(ground)
            .then(if (onClick == null) Modifier else Modifier.clickable(role = Role.Button) { sidebar.state.close(); onClick() })
            .semantics(mergeDescendants = true) { if (progress != null) progressBarRangeInfo = ProgressBarRangeInfo(progress, 0f..1f) }.padding(16.dp, 14.dp)
    ) {
        Row(horizontalArrangement = Arrangement.spacedBy(10.dp), verticalAlignment = Alignment.CenterVertically) {
            if (icon != null) CompositionLocalProvider(LocalContentColor provides color) { Box(Modifier.size(21.dp), Alignment.Center) { icon() } }
            Text(title, color = color, fontSize = 16.sp, lineHeight = 21.sp, fontWeight = FontWeight.Bold)
        }
        Text(value, Modifier.padding(top = 6.dp), color, fontSize = 26.sp, lineHeight = 30.sp, letterSpacing = (-0.5).sp, fontWeight = FontWeight.Bold)
        if (progress != null) Spacer(Modifier.padding(top = 8.dp).fillMaxWidth().height(8.dp).drawBehind {
            val round = CornerRadius(size.height / 2)
            drawRoundRect(color.copy(alpha = 0.26f), cornerRadius = round)
            val part = size.width * progress
            drawRoundRect(color, Offset(if (layoutDirection == androidx.compose.ui.unit.LayoutDirection.Rtl) size.width - part else 0f, 0f), Size(part, size.height), round)
        })
        if (detail != null) Text(detail, Modifier.padding(top = 6.dp), color, fontSize = 14.sp, lineHeight = 19.sp)
    }
}

/**
 * Everything in the sidebar, with [end] kept below the rest. In the look [GoreeSidebarLook.Pieces] the two are separate pieces.
 * In every other look a thin line parts them, as with [GoreeSidebarEnd]. Two columns have a `foot` for this instead.
 */
@Composable
fun ColumnScope.GoreeSidebarPieces(end: @Composable ColumnScope.() -> Unit, modifier: Modifier = Modifier, main: @Composable ColumnScope.() -> Unit) {
    val sidebar = LocalSidebar.current
    val pieces = sidebar.look == GoreeSidebarLook.Pieces
    DisposableEffect(sidebar.state, pieces) { sidebar.state.split = pieces; onDispose { sidebar.state.split = false } }
    val fill = sidebar.layout != GoreeSidebarLayout.Low
    if (!pieces) {
        Column(modifier.weight(1f, fill), content = main)
        GoreeSidebarEnd(content = end)
    } else Column(modifier.weight(1f, fill), Arrangement.spacedBy(8.dp)) {
        Piece(Modifier.weight(1f, fill).fillMaxWidth(), main)
        Piece(Modifier.fillMaxWidth()) { Column(Modifier.padding(12.dp, 8.dp), content = end) }
    }
}

private val BACK by lazy { sidebarIcon("M15 6L9 12L15 18", mirrored = true) }
private val CHECK by lazy { sidebarIcon("M5 13L9.5 17.5L19 7") }
