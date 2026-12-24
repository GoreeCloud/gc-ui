plugins {
    id("com.android.library")
    id("org.jetbrains.kotlin.plugin.compose")
}
android {
    namespace = "com.goreecloud.ui.material3"
    compileSdk {
        version = release(37) { minorApiLevel = 1 }
    }
    defaultConfig {
        minSdk = 26
        testInstrumentationRunner = "androidx.test.runner.AndroidJUnitRunner"
    }
    buildFeatures { compose = true }
    publishing { singleVariant("release") { withSourcesJar() } }
    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
}
dependencies {
    // These types are part of the public API, so apps need them too.
    api("androidx.compose.ui:ui:1.13.0")
    api("androidx.compose.foundation:foundation:1.13.0")
    api("androidx.compose.material3:material3:1.5.0")
    // Only for the Back gesture inside the AI settings.
    implementation("androidx.activity:activity-compose:1.13.0")
    testImplementation("junit:junit:4.13.2")
    // Android brings its own copy. Tests that run without Android need this one.
    testImplementation("org.json:json:20250517")
    androidTestImplementation("androidx.test:runner:1.7.0")
    androidTestImplementation("androidx.test.ext:junit:1.3.0")
    androidTestImplementation("androidx.compose.ui:ui-test-junit4:1.13.0")
    // An empty screen for the tests. It is not part of the released library.
    debugImplementation("androidx.compose.ui:ui-test-manifest:1.13.0")
}
