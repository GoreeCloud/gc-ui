package com.goreecloud.ui.samples.consumer

import android.app.Application
import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.Text
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.unit.dp
import com.goreecloud.ui.material3.GoreeAdaptiveNavigation
import com.goreecloud.ui.material3.GoreeCloudExpressiveTheme
import com.goreecloud.ui.material3.GoreeCloudUnavailableAction
import com.goreecloud.ui.material3.GoreeDestination
import com.goreecloud.ui.material3.GoreeExpressiveButton
import com.goreecloud.ui.material3.GoreeScreenshotSettings
import com.goreecloud.ui.material3.GoreeScreenshots
import com.goreecloud.ui.material3.GoreeUnavailableFeature
import com.goreecloud.ui.material3.GoreeUnavailableState

class ConsumerApplication : Application() {
    lateinit var screenshots: GoreeScreenshots
        private set

    override fun onCreate() {
        super.onCreate()
        screenshots = GoreeScreenshots.install(this)
    }
}

class ConsumerActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
        val screenshots = (application as ConsumerApplication).screenshots
        setContent {
            GoreeCloudExpressiveTheme(customAccent = Color(0xFFB13571)) {
                var page by remember { mutableStateOf("home") }
                val pages = listOf("home" to "Home", "search" to "Search", "settings" to "Settings")
                GoreeAdaptiveNavigation(
                    destinations = pages.map { (id, label) -> GoreeDestination(id, label) { Text(label.take(1)) } },
                    selectedId = page,
                    onDestinationSelected = { page = it }
                ) {
                    Column(Modifier.verticalScroll(rememberScrollState()).padding(horizontal = 20.dp)) {
                        if (page == "settings") GoreeScreenshotSettings(screenshots)
                        else GoreeExpressiveButton("Open settings", { page = "settings" })
                        GoreeCloudUnavailableAction(
                            GoreeUnavailableFeature(
                                GoreeUnavailableState.Planned, "Backup", "Planned", "Backup is planned."
                            )
                        )
                    }
                }
            }
        }
    }
}
