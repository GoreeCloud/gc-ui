package com.goreecloud.ui.samples.interop

import android.app.Application
import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.safeDrawingPadding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import androidx.compose.ui.window.Dialog
import com.goreecloud.ui.material3.GoreeCloudExpressiveTheme
import com.goreecloud.ui.material3.GoreeScreenshotSettings
import com.goreecloud.ui.material3.GoreeScreenshots
import com.goreecloud.ui.material3.GoreeSecretScreen

/** Installs the setting once for the whole app. The lab holds nothing sensitive, so it starts open. */
class InteropApplication : Application() {
    lateinit var screenshots: GoreeScreenshots
        private set

    override fun onCreate() {
        super.onCreate()
        screenshots = GoreeScreenshots.install(this, startsBlocked = false)
    }
}

/** Local test of the shared screenshot setting. The PIN screens are made up and accept nothing. */
class ScreenshotLabActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
        val screenshots = (application as InteropApplication).screenshots
        setContent { ScreenshotLab(screenshots) }
    }
}

@Composable
private fun ScreenshotLab(screenshots: GoreeScreenshots) {
    var pinScreen by rememberSaveable { mutableStateOf(false) }
    var pinDialog by rememberSaveable { mutableStateOf(false) }
    GoreeCloudExpressiveTheme(darkTheme = isSystemInDarkTheme()) {
        Surface(Modifier.fillMaxSize(), color = MaterialTheme.colorScheme.background) {
            Column(
                Modifier.safeDrawingPadding().verticalScroll(rememberScrollState()).padding(24.dp),
                verticalArrangement = Arrangement.spacedBy(16.dp)
            ) {
                TextButton(onClick = { pinScreen = !pinScreen }) {
                    Text(if (pinScreen) "Close PIN screen" else "Open PIN screen")
                }
                TextButton(onClick = { pinDialog = true }) { Text("Open PIN dialog") }
                HorizontalDivider(color = MaterialTheme.colorScheme.outlineVariant)
                if (pinScreen) {
                    GoreeSecretScreen(screenshots) { Text("Sample PIN screen", style = MaterialTheme.typography.titleLarge) }
                } else {
                    GoreeScreenshotSettings(screenshots, hasSecretScreens = true)
                }
            }
        }
        if (pinDialog) {
            Dialog(onDismissRequest = { pinDialog = false }) {
                GoreeSecretScreen(screenshots) {
                    Surface(shape = MaterialTheme.shapes.extraLarge) {
                        Column(Modifier.padding(24.dp), verticalArrangement = Arrangement.spacedBy(16.dp)) {
                            Text("Sample PIN dialog", style = MaterialTheme.typography.titleLarge)
                            TextButton(onClick = { pinDialog = false }) { Text("Close PIN dialog") }
                        }
                    }
                }
            }
        }
    }
}
