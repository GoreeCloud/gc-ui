package com.goreecloud.ui.samples.interop

import android.os.Bundle
import android.view.WindowManager
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.safeDrawingPadding
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.Density
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.text.style.TextDirection
import com.goreecloud.ui.material3.GoreeAccent as AndroidAccent
import com.goreecloud.ui.material3.GoreeCloudExpressiveTheme
import com.goreecloud.ui.material3.GoreeCloudUnavailableAction
import com.goreecloud.ui.material3.GoreeUnavailableFeature
import com.goreecloud.ui.material3.GoreeUnavailableState
import com.goreecloud.ui.multiplatform.GoreeAccent as SharedAccent
import com.goreecloud.ui.multiplatform.GoreeCloudAction
import com.goreecloud.ui.multiplatform.GoreeCloudPanel
import com.goreecloud.ui.multiplatform.GoreeCloudTokens

/** Source-linkage fixture only: no account, networking, storage or invented sync. */
class IntegrationActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        // Synthetic foreground fixture only; no global display setting or permission.
        window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
        val fixture = intent.getStringExtra("gc_availability_fixture")
        setContent {
            if (fixture in setOf("light-en", "dark-en-large", "light-ar-large", "dark-ar")) {
                AvailabilityScreen(requireNotNull(fixture))
            } else {
                IntegrationScreen()
            }
        }
    }
}

@Composable
private fun IntegrationScreen() {
    val dark = isSystemInDarkTheme()
    val sharedColors = GoreeCloudTokens.colors(SharedAccent.Iris, dark)
    var tapCount by remember { mutableIntStateOf(0) }

    // Android M3 Expressive is the OUTER theme. Shared components inherit it,
    // and must not introduce a conflicting nested MaterialTheme.
    GoreeCloudExpressiveTheme(accent = AndroidAccent.Iris, darkTheme = dark) {
        Surface(
            modifier = Modifier.fillMaxSize(),
            color = MaterialTheme.colorScheme.background
        ) {
            Column(
                modifier = Modifier.padding(24.dp),
                verticalArrangement = Arrangement.Center
            ) {
                Text(
                    text = "GoreeCloud UI integration",
                    style = MaterialTheme.typography.headlineSmall,
                    color = MaterialTheme.colorScheme.onBackground
                )
                GoreeCloudPanel(modifier = Modifier.fillMaxWidth()) {
                    Column(modifier = Modifier.padding(20.dp)) {
                        Text(
                            text = "Android Expressive + shared Kotlin UI",
                            color = sharedColors.text
                        )
                        Text(text = "Local button taps: $tapCount")
                        GoreeCloudAction(
                            label = "Count a tap",
                            onClick = { tapCount++ }
                        )
                    }
                }
                Text(
                    text = "Development-only fixture. No live data or services.",
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.onBackground
                )
            }
        }
    }
}

// Explicit synthetic QA cases. Override composition-local scale/direction only;
// do not modify the device locale, system settings, or any real app data.
@Composable
private fun AvailabilityScreen(fixture: String) {
    val arabic = "-ar" in fixture
    val large = fixture.endsWith("-large")
    val density = LocalDensity.current.density
    val feature = if (arabic) {
        GoreeUnavailableFeature(
            GoreeUnavailableState.InDevelopment,
            "النسخ الاحتياطي", "قيد التطوير", "النسخ الاحتياطي قيد التطوير.",
            TextDirection.Rtl
        )
    } else {
        GoreeUnavailableFeature(
            GoreeUnavailableState.InDevelopment,
            "Backup automation", "In Development", "Backup automation is in development.",
            TextDirection.Ltr
        )
    }
    CompositionLocalProvider(
        LocalDensity provides Density(density, fontScale = if (large) 2f else 1f),
        LocalLayoutDirection provides if (arabic) LayoutDirection.Ltr else LayoutDirection.Rtl
    ) {
        GoreeCloudExpressiveTheme(
            accent = AndroidAccent.Iris, darkTheme = fixture.startsWith("dark-")
        ) {
            Surface(modifier = Modifier.fillMaxSize(), color = MaterialTheme.colorScheme.background) {
                Column(
                    modifier = Modifier.fillMaxSize().safeDrawingPadding().verticalScroll(rememberScrollState()).padding(24.dp),
                    verticalArrangement = Arrangement.spacedBy(16.dp)
                ) {
                    Text("Availability runtime fixture", style = MaterialTheme.typography.titleMedium)
                    GoreeCloudUnavailableAction(feature, modifier = Modifier.fillMaxWidth())
                    Text("Development-only fixture. No live data or services.",
                        style = MaterialTheme.typography.bodySmall)
                }
            }
        }
    }
}
