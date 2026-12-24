plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.plugin.compose")
}
android {
    namespace = "com.goreecloud.ui.samples.consumer"
    compileSdk { version = release(37) { minorApiLevel = 1 } }
    defaultConfig {
        applicationId = "com.goreecloud.ui.samples.consumer"
        minSdk = 26
        targetSdk = 36
        versionCode = 1
        versionName = "0.0.0-dev"
    }
    buildFeatures { compose = true }
    // Unsigned, but shrunk like a real app, so missing keep rules show up here.
    buildTypes { release { isMinifyEnabled = true; isShrinkResources = true } }
    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
}
dependencies {
    // The library must bring Compose and Material with it.
    implementation("com.goreecloud.ui:gc-ui-compose:${providers.gradleProperty("gcUiVersion").get()}")
    implementation("androidx.activity:activity-compose:1.13.0")
}
