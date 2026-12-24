package com.goreecloud.ui.material3

import android.app.Activity
import android.app.Application
import android.content.Context
import android.content.SharedPreferences
import android.os.Build
import android.os.Bundle
import android.view.Window
import android.view.WindowManager
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.selection.selectable
import androidx.compose.foundation.selection.selectableGroup
import androidx.compose.foundation.selection.toggleable
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.RadioButton
import androidx.compose.material3.Switch
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.Immutable
import androidx.compose.runtime.Stable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalView
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.dp
import androidx.compose.ui.window.DialogWindowProvider

// Adapted from ScreenPrivacy.kt in GoreeCloud Mobile Commander (Apache-2.0), then extended to cover
// the whole app, secret screens and dialogs. The founder, who owns both, approved its reuse here under
// MIT on December 23, 2026.

/** How the person using the app wants screenshots, screen recording and screen sharing to work. Ordered from closed to open. */
enum class GoreeScreenshotMode { Block, UntilLeaving, Always }

// Names of the saved choices. Changing one would lose people's choices.
internal const val SAVED_APP = "app"
internal const val SAVED_SECRETS = "secrets"
internal const val SAVED_HIDE_FROM_RECENTS = "hide_from_recents"

/** The choices in force now. The choice for secrets is never more open than the choice for the app. */
@Immutable
class GoreeScreenshotChoices internal constructor(
    val app: GoreeScreenshotMode,
    secrets: GoreeScreenshotMode,
    val hideFromRecents: Boolean
) {
    val secrets: GoreeScreenshotMode = minOf(secrets, app)

    internal fun blocks(secretOnScreen: Boolean): Boolean =
        (if (secretOnScreen) secrets else app) == GoreeScreenshotMode.Block

    /** A temporary choice ends when the app is left, so only a lasting one may leave a picture in recent apps. */
    internal fun showsInRecents(secretOnScreen: Boolean): Boolean =
        !hideFromRecents && (if (secretOnScreen) secrets else app) == GoreeScreenshotMode.Always

    /** Null when nothing temporary is in force, so leaving never saves a choice nobody made. */
    internal fun afterLeaving(): GoreeScreenshotChoices? =
        if (app != GoreeScreenshotMode.UntilLeaving && secrets != GoreeScreenshotMode.UntilLeaving) null
        else GoreeScreenshotChoices(app.lasting(), secrets.lasting(), hideFromRecents)

    internal fun with(
        app: GoreeScreenshotMode = this.app,
        secrets: GoreeScreenshotMode = this.secrets,
        hideFromRecents: Boolean = this.hideFromRecents
    ) = GoreeScreenshotChoices(app, secrets, hideFromRecents)

    internal companion object {
        /** A missing value uses the app's starting point. A value that cannot be read counts as blocked and hidden. */
        fun restore(stored: Map<String, *>, startsBlocked: Boolean) = GoreeScreenshotChoices(
            app = if (SAVED_APP in stored) read(stored[SAVED_APP])
                else if (startsBlocked) GoreeScreenshotMode.Block else GoreeScreenshotMode.Always,
            secrets = read(stored[SAVED_SECRETS]),
            hideFromRecents = if (SAVED_HIDE_FROM_RECENTS in stored) stored[SAVED_HIDE_FROM_RECENTS] != false else startsBlocked
        )

        private fun read(value: Any?) =
            if (value == GoreeScreenshotMode.Always.name) GoreeScreenshotMode.Always else GoreeScreenshotMode.Block
    }
}

internal fun GoreeScreenshotMode.lasting() =
    if (this == GoreeScreenshotMode.Always) this else GoreeScreenshotMode.Block

/**
 * One screenshot setting for the whole app. Create it once in [Application.onCreate]. It then applies to
 * every screen of the app by itself, so a new screen cannot be forgotten. Use it on the main thread.
 *
 * It changes only what Android lets others capture. It is not a lock and gives no other access.
 */
@Stable
class GoreeScreenshots private constructor(private val preferences: SharedPreferences, startsBlocked: Boolean) {
    var choices by mutableStateOf(GoreeScreenshotChoices.restore(preferences.all, startsBlocked))
        private set

    /** Before Android 13, recent apps can show the last screen whenever screenshots are allowed. */
    val canHideFromRecents: Boolean = Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU

    private val activities = LinkedHashSet<Activity>()
    private val secretScreens = LinkedHashSet<SecretScreen>()
    private var started = 0

    fun choose(mode: GoreeScreenshotMode) = change(choices.with(app = mode))

    fun chooseForSecrets(mode: GoreeScreenshotMode) = change(choices.with(secrets = mode))

    fun hideFromRecents(hide: Boolean) = change(choices.with(hideFromRecents = hide))

    /**
     * Call when a password, PIN or key screen appears, and close the result when it goes away. Pass the
     * [dialogWindow] if the screen is a dialog, because a dialog is a separate window. In Compose, use
     * [GoreeSecretScreen] instead.
     */
    fun protectSecret(dialogWindow: Window? = null): AutoCloseable {
        val screen = SecretScreen(dialogWindow)
        secretScreens += screen
        refresh()
        return AutoCloseable { if (secretScreens.remove(screen)) refresh() }
    }

    private fun change(next: GoreeScreenshotChoices) {
        choices = next
        refresh()
        preferences.edit()
            .putString(SAVED_APP, next.app.lasting().name)
            .putString(SAVED_SECRETS, next.secrets.lasting().name)
            .putBoolean(SAVED_HIDE_FROM_RECENTS, next.hideFromRecents)
            .apply()
    }

    private fun refresh() {
        activities.forEach(::refresh)
        secretScreens.forEach { it.window?.block(choices.blocks(secretOnScreen = true)) }
    }

    private fun refresh(activity: Activity) {
        val secret = secretScreens.isNotEmpty()
        activity.window.block(choices.blocks(secret))
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU)
            activity.setRecentsScreenshotEnabled(choices.showsInRecents(secret))
    }

    private fun Window.block(block: Boolean) =
        if (block) addFlags(WindowManager.LayoutParams.FLAG_SECURE)
        else clearFlags(WindowManager.LayoutParams.FLAG_SECURE)

    private class SecretScreen(val window: Window?)

    private inner class Watcher : Application.ActivityLifecycleCallbacks {
        override fun onActivityCreated(activity: Activity, savedInstanceState: Bundle?) {
            activities += activity
            refresh(activity)
        }
        override fun onActivityStarted(activity: Activity) { started++ }
        override fun onActivityResumed(activity: Activity) = Unit
        override fun onActivityPaused(activity: Activity) = Unit
        override fun onActivityStopped(activity: Activity) {
            started = maxOf(0, started - 1)
            // Turning the phone restarts a screen but does not leave the app.
            if (started == 0 && !activity.isChangingConfigurations) choices.afterLeaving()?.let(::change)
        }
        override fun onActivitySaveInstanceState(activity: Activity, outState: Bundle) = Unit
        override fun onActivityDestroyed(activity: Activity) { activities -= activity }
    }

    companion object {
        /**
         * @param startsBlocked true for an app that handles sensitive information. An app that already had its
         * own switch passes the opposite of the old "allow" value. It is used only until the person makes a choice here.
         */
        fun install(
            application: Application,
            startsBlocked: Boolean = true,
            preferences: SharedPreferences = application.getSharedPreferences("goree_screenshots", Context.MODE_PRIVATE)
        ): GoreeScreenshots = GoreeScreenshots(preferences, startsBlocked)
            .also { application.registerActivityLifecycleCallbacks(it.Watcher()) }
    }
}

/** Wrap every screen or dialog where someone types or sees a password, PIN or key. */
@Composable
fun GoreeSecretScreen(screenshots: GoreeScreenshots, content: @Composable () -> Unit) {
    val dialogWindow = (LocalView.current.parent as? DialogWindowProvider)?.window
    DisposableEffect(screenshots, dialogWindow) {
        val protection = screenshots.protectSecret(dialogWindow)
        onDispose { protection.close() }
    }
    content()
}

/** Text of the setting. Translate all of it together. */
@Immutable
data class GoreeScreenshotText(
    val heading: String = "Screenshots",
    val detail: String = "Choose how screenshots, screen recording and screen sharing work in this app.",
    val block: String = "Block",
    val blockDetail: String = "Nothing on screen can be captured.",
    val untilLeaving: String = "Allow until I leave",
    val untilLeavingDetail: String = "Blocks again when you leave the app or the screen turns off.",
    val always: String = "Always allow",
    val alwaysDetail: String = "Anything on screen can be captured until you change this.",
    val secretsHeading: String = "Passwords, PINs and keys",
    val secretsDetail: String = "Anyone who gets a picture of these screens can see your secret.",
    val hideFromRecents: String = "Hide the picture in recent apps",
    val recentsNotice: String = "On this version of Android, recent apps can show the last screen while screenshots are allowed."
)

/**
 * The setting itself, for the app's settings screen. Set [hasSecretScreens] when the app uses
 * [GoreeSecretScreen] or [GoreeScreenshots.protectSecret]. Their choice appears once screenshots are allowed.
 */
@Composable
fun GoreeScreenshotSettings(
    screenshots: GoreeScreenshots,
    modifier: Modifier = Modifier,
    hasSecretScreens: Boolean = false,
    text: GoreeScreenshotText = GoreeScreenshotText()
) {
    val choices = screenshots.choices
    val allowed = choices.app != GoreeScreenshotMode.Block
    Column(modifier.fillMaxWidth()) {
        ScreenshotChoice(text.heading, text.detail, GoreeScreenshotMode.entries, choices.app, text, screenshots::choose)
        if (allowed && hasSecretScreens) {
            ScreenshotChoice(
                text.secretsHeading, text.secretsDetail, GoreeScreenshotMode.entries.filter { it <= choices.app },
                choices.secrets, text, screenshots::chooseForSecrets, Modifier.padding(top = 24.dp)
            )
        }
        if (allowed && !screenshots.canHideFromRecents) {
            Text(text.recentsNotice, Modifier.padding(top = 16.dp), style = MaterialTheme.typography.bodyMedium)
        } else if (choices.app == GoreeScreenshotMode.Always) {
            Row(
                Modifier.padding(top = 16.dp).fillMaxWidth().heightIn(min = 56.dp)
                    .toggleable(choices.hideFromRecents, role = Role.Switch, onValueChange = screenshots::hideFromRecents),
                verticalAlignment = Alignment.CenterVertically
            ) {
                Text(text.hideFromRecents, Modifier.weight(1f), style = MaterialTheme.typography.bodyLarge)
                Spacer(Modifier.width(12.dp))
                Switch(choices.hideFromRecents, onCheckedChange = null)
            }
        }
    }
}

@Composable
private fun ScreenshotChoice(
    title: String,
    detail: String,
    modes: List<GoreeScreenshotMode>,
    selected: GoreeScreenshotMode,
    text: GoreeScreenshotText,
    onSelect: (GoreeScreenshotMode) -> Unit,
    modifier: Modifier = Modifier
) {
    Column(modifier) {
        Text(title, Modifier.semantics { heading() }, style = MaterialTheme.typography.titleMedium)
        Text(
            detail, Modifier.padding(top = 4.dp, bottom = 8.dp),
            color = MaterialTheme.colorScheme.onSurfaceVariant, style = MaterialTheme.typography.bodyMedium
        )
        Column(Modifier.selectableGroup()) {
            modes.forEach { mode ->
                val (label, explanation) = when (mode) {
                    GoreeScreenshotMode.Block -> text.block to text.blockDetail
                    GoreeScreenshotMode.UntilLeaving -> text.untilLeaving to text.untilLeavingDetail
                    GoreeScreenshotMode.Always -> text.always to text.alwaysDetail
                }
                Row(
                    Modifier.fillMaxWidth().heightIn(min = 56.dp)
                        .selectable(mode == selected, role = Role.RadioButton) { onSelect(mode) }
                        .padding(vertical = 8.dp),
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    RadioButton(mode == selected, onClick = null)
                    Spacer(Modifier.width(12.dp))
                    Column(Modifier.weight(1f)) {
                        Text(label, style = MaterialTheme.typography.bodyLarge)
                        Text(
                            explanation, color = MaterialTheme.colorScheme.onSurfaceVariant,
                            style = MaterialTheme.typography.bodyMedium
                        )
                    }
                }
            }
        }
    }
}
