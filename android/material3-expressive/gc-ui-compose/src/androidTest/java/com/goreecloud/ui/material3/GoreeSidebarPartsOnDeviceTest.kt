package com.goreecloud.ui.material3

import android.os.Build
import androidx.activity.ComponentActivity
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.ColumnScope
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.requiredSize
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateListOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.toPixelMap
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.test.assertCountEquals
import androidx.compose.ui.test.assertIsDisplayed
import androidx.compose.ui.test.assertIsOff
import androidx.compose.ui.test.assertIsOn
import androidx.compose.ui.test.assertIsSelected
import androidx.compose.ui.test.captureToImage
import androidx.compose.ui.test.click
import androidx.compose.ui.test.getUnclippedBoundsInRoot
import androidx.compose.ui.test.junit4.createAndroidComposeRule
import androidx.compose.ui.test.onAllNodesWithContentDescription
import androidx.compose.ui.test.onAllNodesWithText
import androidx.compose.ui.test.onLast
import androidx.compose.ui.test.onNodeWithContentDescription
import androidx.compose.ui.test.onNodeWithTag
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.onRoot
import androidx.compose.ui.test.performClick
import androidx.compose.ui.test.performTouchInput
import androidx.compose.ui.test.swipe
import androidx.compose.ui.unit.Density
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.width
import androidx.test.ext.junit.runners.AndroidJUnit4
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Assume.assumeTrue
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith

/** The second set of sidebars on a real Android. */
@RunWith(AndroidJUnit4::class)
class GoreeSidebarPartsOnDeviceTest {
    @get:Rule val rule = createAndroidComposeRule<ComponentActivity>()
    private lateinit var state: GoreeSidebarState
    private var went = ""

    private fun show(
        look: GoreeSidebarLook = GoreeSidebarLook.Glass, layout: GoreeSidebarLayout = GoreeSidebarLayout.Tall, font: Float = 1f, fromEnd: Boolean = false,
        stay: Boolean = false, page: @Composable () -> Unit = { Box(Modifier.fillMaxSize().statusBarsPadding()) { GoreeSidebarButton(state) } }, sidebar: @Composable ColumnScope.() -> Unit
    ) = rule.setContent {
        val now = LocalDensity.current
        CompositionLocalProvider(LocalDensity provides Density(now.density, font)) {
            GoreeCloudExpressiveTheme(darkTheme = false, reduceMotion = true) {
                state = rememberGoreeSidebarState()
                GoreeSidebar(state, "Places", sidebar, layout = layout, look = look, fromEnd = fromEnd, stayOpen = stay, page = page)
            }
        }
    }
    private fun open() { rule.onNodeWithContentDescription("Open sidebar").performClick(); rule.waitForIdle(); assertTrue(state.isOpen) }
    private fun back() { rule.runOnUiThread { rule.activity.onBackPressedDispatcher.onBackPressed() }; rule.waitForIdle() }

    @Test fun tilesGoToAPlaceInEveryLookAndLargeText() {
        var look by mutableStateOf(GoreeSidebarLook.Glass); var font by mutableStateOf(1f)
        rule.setContent {
            val now = LocalDensity.current
            CompositionLocalProvider(LocalDensity provides Density(now.density, font)) { GoreeCloudExpressiveTheme(reduceMotion = true) {
                state = rememberGoreeSidebarState()
                GoreeSidebar(state, "Files", look = look, sidebar = {
                    GoreeSidebarHeader("Files")
                    GoreeSidebarList { item { GoreeSidebarTiles(listOf("Recent", "Images", "Music").map { name -> GoreeSidebarTile(name, { went = name }, "12", name == "Recent") {} }) } }
                }) { GoreeSidebarButton(state) }
            } }
        }
        for (f in listOf(1f, 2f)) for (k in GoreeSidebarLook.entries) {
            rule.runOnIdle { look = k; font = f }
            open(); rule.onNodeWithText("Recent").assertIsSelected()
            val a = rule.onNodeWithText("Recent").getUnclippedBoundsInRoot(); val b = rule.onNodeWithText("Images").getUnclippedBoundsInRoot()
            assertTrue("$k $f $a $b", if (f == 1f) b.left > a.right && b.top == a.top else b.top > a.bottom)
            rule.onNodeWithText("Images").performClick(); rule.waitForIdle(); assertFalse(state.isOpen); assertEquals("Images", went); went = ""
        }
    }

    @Test fun groupsShowAndHideTheirPlaces() {
        show { var on by remember { mutableStateOf(false) }; GoreeSidebarHeader("Vault"); GoreeSidebarList { item { GoreeSidebarGroup("Items", on, { on = it }, count = "2") { GoreeSidebarItem("Logins", { went = "Logins" }) } } } }
        open(); rule.onAllNodesWithText("Logins").assertCountEquals(0)
        rule.onNodeWithText("Items").performClick(); rule.onNodeWithText("Logins").assertIsDisplayed(); assertTrue(state.isOpen)
        rule.onNodeWithText("Items").performClick(); rule.onAllNodesWithText("Logins").assertCountEquals(0)
    }

    @Test fun backGoesUpOneLevelBeforeItCloses() {
        val path = mutableStateListOf<String>()
        show {
            GoreeSidebarLevel(path.lastOrNull() ?: "Drive", path.size, if (path.isEmpty()) null else ({ path.removeAt(path.lastIndex); Unit }))
            GoreeSidebarList { item { GoreeSidebarDeeper(if (path.isEmpty()) "Documents" else "Plans", { path += if (path.isEmpty()) "Documents" else "Plans" }) }; item { GoreeSidebarItem("All files", { went = "all" }) } }
        }
        open(); rule.onAllNodesWithContentDescription("Back").assertCountEquals(0)
        rule.onNodeWithText("Documents").performClick(); rule.onNodeWithText("Plans").performClick(); rule.waitForIdle(); assertEquals(listOf("Documents", "Plans"), path.toList())
        back(); assertEquals(listOf("Documents"), path.toList()); assertTrue(state.isOpen)
        rule.onNodeWithContentDescription("Back").performClick(); rule.waitForIdle(); assertTrue(path.isEmpty()); assertTrue(state.isOpen)
        back(); assertFalse(state.isOpen); assertFalse(rule.activity.isFinishing)
    }

    @Test fun accountsAndFiltersKeepItOpen() {
        show {
            var who by remember { mutableStateOf("a") }; var on by remember { mutableStateOf(false) }
            GoreeSidebarHeader("Mail")
            GoreeSidebarAccounts(listOf(GoreeSidebarAccount("a", "Home", count = "3", countLabel = "3 new"), GoreeSidebarAccount("b", "Garden")), who, { who = it })
            Text("Places of $who")
            GoreeSidebarChoices { GoreeSidebarChoice("Bike", on, { on = it }, Modifier.testTag("bike")) }
        }
        open(); rule.onNodeWithText("Garden").performClick().assertIsSelected(); rule.onNodeWithText("Places of b").assertIsDisplayed()
        rule.onNodeWithTag("bike").assertIsOff().performClick().assertIsOn(); assertTrue(state.isOpen)
    }

    @Test fun largeNamesSmallPlacesAndTheLiveCardLeadSomewhere() {
        show {
            GoreeSidebarHeader("Assistant"); GoreeSidebarLiveCard("Copying", "12 of 40", progress = 0.3f, onClick = { went = "live" })
            GoreeSidebarList { item { GoreeSidebarLargeItem("Chats", { went = "chats" }, detail = "Seeds", selected = true) } }
            GoreeSidebarSmallPlaces { GoreeSidebarSmallItem("Agents", { went = "agents" }) {} }
        }
        open(); rule.onNodeWithText("Chats").assertIsSelected()
        for ((name, place) in listOf("Chats" to "chats", "Agents" to "agents", "12 of 40" to "live")) { if (!state.isOpen) open(); rule.onNodeWithText(name).performClick(); rule.waitForIdle(); assertEquals(place, went); assertFalse(state.isOpen) }
    }

    @Test fun fromTheEndItSitsAndSwipesOnTheOtherSide() {
        var direction by mutableStateOf(LayoutDirection.Ltr)
        rule.setContent { CompositionLocalProvider(LocalLayoutDirection provides direction) { GoreeCloudExpressiveTheme(reduceMotion = true) {
            state = rememberGoreeSidebarState()
            GoreeSidebar(state, "Places", fromEnd = true, sidebar = { GoreeSidebarHeader("Files"); GoreeSidebarList(Modifier.testTag("list")) { item { GoreeSidebarItem("Place", {}) } } }) { GoreeSidebarButton(state, thumb = true) }
        } } }
        for ((way, side) in listOf(LayoutDirection.Ltr to 1f, LayoutDirection.Rtl to -1f)) {
            rule.runOnIdle { direction = way }; open()
            val list = rule.onNodeWithTag("list").getUnclippedBoundsInRoot(); val root = rule.onRoot().getUnclippedBoundsInRoot()
            assertTrue("$way $list", if (side > 0) list.left >= 56.dp else root.right - list.right >= 56.dp)
            fun move(part: Float) { rule.onNodeWithTag("list").performTouchInput { swipe(center, center + Offset(width * part, 0f), 900) }; rule.waitForIdle() }
            move(side * -0.4f); assertTrue(state.isOpen); move(side * 0.49f); assertFalse(state.isOpen)
        }
    }

    @Test fun aSwipeAcrossThePageOpensItOnlyWhereTheAppWantsThat() {
        var allowed by mutableStateOf(true); var end by mutableStateOf(false)
        rule.setContent { GoreeCloudExpressiveTheme(reduceMotion = true) {
            state = rememberGoreeSidebarState()
            GoreeSidebar(state, "Places", fromEnd = end, openBySwipe = allowed, sidebar = { GoreeSidebarHeader("Files") }) { Box(Modifier.fillMaxSize().testTag("page").statusBarsPadding()) { GoreeSidebarButton(state) } }
        } }
        fun move(part: Float) { rule.onNodeWithTag("page").performTouchInput { swipe(center, center + Offset(width * part, 0f), 900) }; rule.waitForIdle() }
        for ((side, way) in listOf(false to 1f, true to -1f)) {
            rule.runOnIdle { end = side }; rule.waitForIdle()
            move(way * 0.1f); assertFalse("a short swipe", state.isOpen); move(way * -0.45f); assertFalse("the other way", state.isOpen); move(way * 0.45f); assertTrue(state.isOpen); back(); assertFalse(state.isOpen)
        }
        rule.runOnIdle { allowed = false }; rule.waitForIdle(); move(-0.45f); assertFalse(state.isOpen)
    }

    @Test fun onATabletItStaysAndBecomesSlimAndOnAPhoneItDoesNot() {
        var wide by mutableStateOf(true); var tapped = 0
        rule.setContent { val now = LocalDensity.current
            // The screen of the emulator is a phone, so the density makes room for 1000 dp.
            Box(Modifier.fillMaxSize()) { CompositionLocalProvider(LocalDensity provides if (wide) Density(rule.activity.resources.displayMetrics.widthPixels / 1000f, 1f) else now) { GoreeCloudExpressiveTheme(reduceMotion = true) {
                state = rememberGoreeSidebarState()
                GoreeSidebar(state, "Mail", stayOpen = true, sidebar = { GoreeSidebarHeader("Mail"); GoreeSidebarList(Modifier.testTag("list")) { item { GoreeSidebarItem("Sent", { went = "sent" }) } } }) {
                    Box(Modifier.fillMaxSize().statusBarsPadding()) { GoreeSidebarButton(state); TextButton({ tapped++ }, Modifier.testTag("page")) { Text("On the page") } }
                }
            } } }
        }
        rule.waitForIdle(); assertTrue(state.stays); assertFalse(state.isOpen)
        rule.onAllNodesWithContentDescription("Open sidebar").assertCountEquals(0); rule.onAllNodesWithContentDescription("Close sidebar").assertCountEquals(0)
        rule.onNodeWithText("Sent").performClick(); assertEquals("sent", went); rule.onNodeWithText("Sent").assertIsDisplayed()
        rule.onNodeWithText("On the page").performClick(); rule.runOnIdle { assertEquals("the page beside it works", 1, tapped) }
        fun width() = rule.onNodeWithTag("list").getUnclippedBoundsInRoot().width
        val before = width(); rule.onNodeWithContentDescription("Make the sidebar slim").performClick(); rule.waitForIdle()
        assertTrue("$before ${width()}", width() < before / 2); rule.onNodeWithText("Sent").assertIsDisplayed()
        rule.onNodeWithContentDescription("Make the sidebar wide").performClick(); rule.waitForIdle(); assertEquals(before, width())
        rule.runOnIdle { wide = false }; rule.waitForIdle(); assertFalse(state.stays); rule.onAllNodesWithText("Sent").assertCountEquals(0)
        open(); rule.onNodeWithText("Sent").assertIsDisplayed(); back(); assertFalse(state.isOpen)
    }

    /** Over a red page: each piece is glass, and what is between them is the page itself. */
    @Test fun separatePiecesLeaveThePageBetweenThem() {
        assumeTrue(Build.VERSION.SDK_INT >= 31)
        var look by mutableStateOf(GoreeSidebarLook.Pieces)
        rule.setContent { GoreeCloudExpressiveTheme(darkTheme = false, reduceMotion = true) {
            state = rememberGoreeSidebarState()
            GoreeSidebar(state, "Red", look = look, layout = GoreeSidebarLayout.Columns, sidebar = {
                GoreeSidebarColumns(listOf(GoreeSidebarKind("a", "Chats") {}), "a", {}, foot = { Text("Foot", Modifier.testTag("foot")) }) { GoreeSidebarHeader("Chats"); GoreeSidebarList(Modifier.testTag("list")) {} }
            }) { Box(Modifier.fillMaxSize().background(Color.Red).statusBarsPadding()) { GoreeSidebarButton(state) } }
        } }
        open(); rule.onNodeWithTag("foot").assertIsDisplayed()
        val list = rule.onNodeWithTag("list").captureToImage().toPixelMap(); val glass = list[list.width / 2, list.height / 2]
        assertTrue("$glass", glass.red > 0.98f && glass.green in 0.80f..0.94f)
        val at = rule.onNodeWithTag("list").getUnclippedBoundsInRoot(); val whole = rule.onRoot().captureToImage().toPixelMap(); val density = rule.density
        val between = with(density) { whole[(at.left - 4.dp).roundToPx(), ((at.top + at.bottom) / 2).roundToPx()] }
        assertTrue("$between", between.red > 0.3f && between.green < 0.12f && between.blue < 0.12f)
        rule.runOnIdle { look = GoreeSidebarLook.Glass }; rule.waitForIdle()
        val joined = rule.onRoot().captureToImage().toPixelMap().let { with(density) { it[(at.left - 4.dp).roundToPx(), ((at.top + at.bottom) / 2).roundToPx()] } }
        assertTrue("one surface again: $joined", joined.green > 0.2f || joined.red < 0.9f)
    }

    @Test fun aSoftColorStaysSoftAndAForgottenPieceIsStillPainted() {
        assumeTrue(Build.VERSION.SDK_INT >= 31)
        var look by mutableStateOf(GoreeSidebarLook.Soft)
        rule.setContent { GoreeCloudExpressiveTheme(darkTheme = false, reduceMotion = true) {
            state = rememberGoreeSidebarState()
            GoreeSidebar(state, "Red", look = look, colors = GoreeSidebarDefaults.colors().copy(soft = Color(0xFFD5EEDF), onSoft = Color(0xFF0B3B29)), sidebar = { GoreeSidebarHeader("Chats"); GoreeSidebarList(Modifier.testTag("list")) {} }) { Box(Modifier.fillMaxSize().background(Color.Red).statusBarsPadding()) { GoreeSidebarButton(state) } }
        } }
        open(); fun middle() = rule.onNodeWithTag("list").captureToImage().toPixelMap().let { it[it.width / 2, it.height / 2] }
        assertEquals(Color(0xFFD5EEDF), middle())
        rule.runOnIdle { look = GoreeSidebarLook.Pieces }; rule.waitForIdle()
        assertTrue("${middle()}", middle().green in 0.80f..0.94f)
    }
}
