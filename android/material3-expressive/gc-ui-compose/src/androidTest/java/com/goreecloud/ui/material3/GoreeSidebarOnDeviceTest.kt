package com.goreecloud.ui.material3

import android.os.Build
import androidx.activity.ComponentActivity
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.foundation.layout.Box
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.getValue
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
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.SemanticsActions
import androidx.compose.ui.semantics.SemanticsProperties
import androidx.compose.ui.test.SemanticsMatcher
import androidx.compose.ui.test.assert
import androidx.compose.ui.test.assertCountEquals
import androidx.compose.ui.test.assertIsDisplayed
import androidx.compose.ui.test.assertIsSelected
import androidx.compose.ui.test.captureToImage
import androidx.compose.ui.test.click
import androidx.compose.ui.test.getUnclippedBoundsInRoot
import androidx.compose.ui.test.hasClickAction
import androidx.compose.ui.test.hasContentDescription
import androidx.compose.ui.test.hasText
import androidx.compose.ui.test.junit4.StateRestorationTester
import androidx.compose.ui.test.junit4.createAndroidComposeRule
import androidx.compose.ui.test.onAllNodesWithContentDescription
import androidx.compose.ui.test.onAllNodesWithText
import androidx.compose.ui.test.onLast
import androidx.compose.ui.test.onNodeWithContentDescription
import androidx.compose.ui.test.onNodeWithTag
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.onRoot
import androidx.compose.ui.test.performClick
import androidx.compose.ui.test.performSemanticsAction
import androidx.compose.ui.test.performTextInput
import androidx.compose.ui.test.performTouchInput
import androidx.compose.ui.test.swipe
import androidx.compose.ui.text.TextLayoutResult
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

/** The real sidebar on a real Android. */
@RunWith(AndroidJUnit4::class)
class GoreeSidebarOnDeviceTest {
    @get:Rule val rule = createAndroidComposeRule<ComponentActivity>()
    private lateinit var state: GoreeSidebarState
    private var went = ""
    private var tapped = 0

    @androidx.compose.runtime.Composable
    private fun Sample(layout: GoreeSidebarLayout = GoreeSidebarLayout.Tall, look: GoreeSidebarLook = GoreeSidebarLook.Glass, aside: Boolean = false, rows: Int = 4) {
        GoreeCloudExpressiveTheme(reduceMotion = true) {
            state = rememberGoreeSidebarState()
            GoreeSidebar(state, "Memos", layout = layout, look = look, pageAside = aside, sidebar = {
                val list: @androidx.compose.runtime.Composable androidx.compose.foundation.layout.ColumnScope.() -> Unit = {
                    GoreeSidebarHeader("Memos", detail = "64 memos", icon = { Box(Modifier.size(24.dp)) })
                    GoreeSidebarList(Modifier.testTag("list")) { items(rows) { GoreeSidebarItem("Place $it", { went = "Place $it" }, selected = it == 1, count = "$it") } }
                    GoreeSidebarEnd { GoreeSidebarItem("Settings", { went = "Settings" }) }
                }
                if (layout == GoreeSidebarLayout.Columns) {
                    var kind by remember { mutableStateOf("a") }
                    GoreeSidebarColumns(listOf(GoreeSidebarKind("a", "Chats") {}, GoreeSidebarKind("b", "Files") {}), kind, { kind = it }) { if (kind == "a") list() else Text("Only files") }
                } else list()
            }) {
                Scaffold(bottomBar = {
                    if (layout == GoreeSidebarLayout.Low) GoreeSidebarBar(state, listOf("a", "b", "c").map { GoreeDestination(it, "Bar $it") {} }, "a", {}, Modifier.testTag("bar"))
                }) { padding ->
                    Column(Modifier.fillMaxSize().statusBarsPadding()) {
                        if (layout != GoreeSidebarLayout.Low) GoreeSidebarButton(state)
                        TextButton({ tapped++ }) { Text("On the page") }
                        Text("", Modifier.size(padding.calculateBottomPadding()))
                    }
                }
            }
        }
    }

    private fun open() { rule.onNodeWithContentDescription("Open sidebar").performClick(); rule.waitForIdle(); assertTrue(state.isOpen) }
    private fun closed() { rule.waitForIdle(); assertFalse(state.isOpen); rule.onAllNodesWithText("Place 0").assertCountEquals(0) }

    @Test fun everyLayoutAndLookOpensAndClosesWithBack() {
        var layout by mutableStateOf(GoreeSidebarLayout.Tall); var look by mutableStateOf(GoreeSidebarLook.Glass); var aside by mutableStateOf(false)
        rule.setContent { Sample(layout, look, aside) }
        for (l in GoreeSidebarLayout.entries) for (k in GoreeSidebarLook.entries) for (a in listOf(false, true)) {
            rule.runOnIdle { layout = l; look = k; aside = a }
            open()
            rule.onNodeWithText("Place 1").assertIsDisplayed().assertIsSelected()
            rule.runOnUiThread { rule.activity.onBackPressedDispatcher.onBackPressed() }
            closed()
            assertFalse("back closes the sidebar, not the app", rule.activity.isFinishing)
        }
    }

    @Test fun nobodyReachesThePageBehindIt() {
        rule.setContent { Sample() }
        open()
        rule.onAllNodesWithText("On the page").assertCountEquals(0)
        rule.onAllNodesWithContentDescription("Open sidebar").assertCountEquals(0)
        // A tap beside it only closes it.
        rule.onRoot().performTouchInput { click(Offset(right - 20f, centerY)) }
        closed(); assertEquals(0, tapped)
        rule.onNodeWithText("On the page").performClick(); rule.runOnIdle { assertEquals(1, tapped) }
    }

    @Test fun aPlaceTakesThePersonThereAndCloses() {
        rule.setContent { Sample() }
        open(); rule.onNodeWithText("Place 3").performClick(); closed(); assertEquals("Place 3", went)
        open(); rule.onNodeWithText("Settings").performClick(); closed(); assertEquals("Settings", went)
        open(); rule.onAllNodesWithContentDescription("Close sidebar").onLast().performClick(); closed()
    }

    @Test fun slimHasNoVisibleButtonButStillACloseAction() {
        rule.setContent { Sample(GoreeSidebarLayout.Slim) }
        open(); rule.onAllNodesWithContentDescription("Close sidebar").onLast().performClick(); closed()
    }

    @Test fun aLongSwipeTowardTheEdgeClosesItAndOthersDoNot() {
        var direction by mutableStateOf(LayoutDirection.Ltr)
        rule.setContent { CompositionLocalProvider(LocalLayoutDirection provides direction) { Sample() } }
        for ((way, side) in listOf(LayoutDirection.Ltr to -1f, LayoutDirection.Rtl to 1f)) {
            rule.runOnIdle { direction = way }
            open()
            fun move(part: Float) { rule.onNodeWithTag("list").performTouchInput { swipe(center, center + Offset(width * part, 0f), 900) }; rule.waitForIdle() }
            move(side * 0.1f); assertTrue(state.isOpen)
            move(side * -0.4f); assertTrue(state.isOpen)
            move(side * 0.49f); closed()
        }
    }

    @Test fun lowSitsAboveTheBar() {
        rule.setContent { Sample(GoreeSidebarLayout.Low) }
        val bar = rule.onNodeWithTag("bar").getUnclippedBoundsInRoot()
        open()
        val last = rule.onNodeWithText("Settings").getUnclippedBoundsInRoot()
        assertTrue("$last $bar", last.bottom <= bar.top)
        rule.onNodeWithText("Place 0").assertIsDisplayed()
    }

    @Test fun twoColumnsChangeTheListAndStayOpen() {
        rule.setContent { Sample(GoreeSidebarLayout.Columns) }
        open(); rule.onNodeWithText("Files").performClick(); rule.onNodeWithText("Only files").assertIsDisplayed(); assertTrue(state.isOpen)
    }

    @Test fun aPlaceBetweenTheKindsClosesAndIsNoTab() {
        rule.setContent { WithPlaces { went = it } }
        open(); rule.onNodeWithTag("home").assert(SemanticsMatcher.expectValue(SemanticsProperties.Role, Role.Button)).performClick()
        closed(); assertEquals("home", went)
        open(); rule.onNodeWithTag("chats").assert(SemanticsMatcher.expectValue(SemanticsProperties.Role, Role.Tab)).assertIsSelected()
    }

    @Test fun longNamesBesideTheListStayWholeInLargeText() {
        rule.setContent {
            val now = LocalDensity.current
            CompositionLocalProvider(LocalDensity provides Density(now.density, 2f)) { WithPlaces {} }
        }
        open()
        for (name in listOf("Chats", "Scheduled", "Artifacts")) {
            val seen = mutableListOf<TextLayoutResult>()
            rule.onNodeWithText(name, useUnmergedTree = true).performSemanticsAction(SemanticsActions.GetTextLayoutResult) { it(seen) }
            assertEquals(name, 1, seen.single().lineCount); assertFalse(name, seen.single().hasVisualOverflow)
        }
    }

    @Composable
    private fun WithPlaces(go: (String) -> Unit) = GoreeCloudExpressiveTheme(false) {
        state = rememberGoreeSidebarState()
        GoreeSidebar(state, "Menu", layout = GoreeSidebarLayout.Columns, sidebar = {
            fun kind(name: String, page: Boolean) = GoreeSidebarKind(name.lowercase(), name, page, Modifier.testTag(name.lowercase())) {}
            GoreeSidebarColumns(listOf(kind("Home", true), kind("Chats", false), kind("Artifacts", false), kind("Scheduled", true)), "chats", go) { Text("Place 0") }
        }) { GoreeSidebarButton(state) }
    }

    @Test fun largeTextAndALongListKeepTheEndInPlace() {
        rule.setContent {
            val now = LocalDensity.current
            CompositionLocalProvider(LocalDensity provides Density(now.density, 2f)) { Sample(rows = 60) }
        }
        open(); rule.onNodeWithText("Settings").assertIsDisplayed(); rule.onNodeWithText("Memos").assertIsDisplayed()
        val list = rule.onNodeWithTag("list").getUnclippedBoundsInRoot(); val root = rule.onRoot().getUnclippedBoundsInRoot()
        assertTrue("$list $root", root.right - list.right >= 55.dp && list.width > 250.dp)
    }

    @Test fun anOpenSidebarSurvivesRotation() {
        val again = StateRestorationTester(rule)
        again.setContent { Sample() }
        open(); again.emulateSavedInstanceStateRestore(); rule.waitForIdle(); assertTrue(state.isOpen); rule.onNodeWithText("Place 0").assertIsDisplayed()
    }

    /** Looks at the real pixels over a red page: glass lets some red through, and the other looks and a switched-off app do not. */
    @Test fun glassIsTheDefaultAndShowsThePage() {
        assumeTrue(Build.VERSION.SDK_INT >= 31)
        var look by mutableStateOf<GoreeSidebarLook?>(null); var allowed by mutableStateOf(true); var aside by mutableStateOf(false)
        rule.setContent {
            GoreeCloudExpressiveTheme(darkTheme = false, reduceMotion = true) {
                val s = rememberGoreeSidebarState(); state = s
                val inside: @androidx.compose.runtime.Composable () -> Unit = {
                    val parts: @androidx.compose.runtime.Composable androidx.compose.foundation.layout.ColumnScope.() -> Unit = { GoreeSidebarHeader("Red"); GoreeSidebarList(Modifier.testTag("list")) { } }
                    val page: @androidx.compose.runtime.Composable () -> Unit = { Box(Modifier.fillMaxSize().background(Color.Red).statusBarsPadding()) { GoreeSidebarButton(s) } }
                    val chosen = look
                    if (chosen == null) GoreeSidebar(s, "Red", parts, pageAside = aside, page = page) else GoreeSidebar(s, "Red", parts, look = chosen, page = page)
                }
                if (allowed) inside() else GoreeFrostedGlass(false, inside)
            }
        }
        fun middle(): Color { open(); val picture = rule.onNodeWithTag("list").captureToImage().toPixelMap(); val seen = picture[picture.width / 2, picture.height / 2]; rule.runOnIdle { state.close() }; rule.waitForIdle(); return seen }
        val glass = middle()
        assertTrue("$glass", glass.red > 0.98f && glass.green in 0.80f..0.94f && glass.blue in 0.80f..0.94f)
        rule.runOnIdle { look = GoreeSidebarLook.Plain }; assertEquals(Color.White, middle())
        rule.runOnIdle { look = null; aside = true }; assertEquals("solid when the page moves aside", Color.White, middle())
        rule.runOnIdle { aside = false; allowed = false }; assertEquals("solid when the app turned glass off", Color.White, middle())
    }

    @Test fun foldersAndSearch() {
        var query by mutableStateOf(""); var shown by mutableStateOf(false); var place = ""
        rule.setContent {
            GoreeCloudExpressiveTheme(reduceMotion = true) {
                val s = rememberGoreeSidebarState(true); state = s
                GoreeSidebar(s, "Files", sidebar = {
                    GoreeSidebarHeader("Files")
                    GoreeSidebarSearch(query, { query = it }, "Find a folder")
                    GoreeSidebarList {
                        item { GoreeSidebarFolder("Documents", { place = "Documents" }, expanded = shown, onExpand = { shown = it }) }
                        if (shown) item { GoreeSidebarFolder("Taxes", { place = "Taxes" }, depth = 1, selected = true) }
                    }
                }) { Box(Modifier.fillMaxSize()) }
            }
        }
        rule.onAllNodesWithText("Taxes").assertCountEquals(0)
        rule.onNode(hasContentDescription("Documents, Show folders inside") and hasClickAction()).performClick()
        rule.onNodeWithText("Taxes").assertIsDisplayed().assertIsSelected(); assertTrue(state.isOpen)
        rule.onNodeWithContentDescription("Find a folder").performTextInput("tax"); rule.runOnIdle { assertEquals("tax", query) }
        rule.onNode(hasText("Taxes") and hasClickAction()).performClick(); rule.waitForIdle(); assertEquals("Taxes", place); assertFalse(state.isOpen)
    }
}
