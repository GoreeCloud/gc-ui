@file:OptIn(kotlinx.validation.ExternalApi::class)

import groovy.json.JsonSlurper
import java.util.jar.JarFile
import java.util.zip.ZipFile
import kotlinx.validation.api.dump
import kotlinx.validation.api.filterOutNonPublic
import kotlinx.validation.api.loadApiFromJvmClasses

buildscript {
    repositories { mavenCentral() }
    // The API reader needs this to tell public Kotlin code from internal code, but does not bring it along.
    dependencies { classpath("org.jetbrains.kotlin:kotlin-metadata-jvm:2.2.10") }
}

plugins {
    id("com.android.library") version "9.2.0" apply false
    id("org.jetbrains.kotlin.plugin.compose") version "2.2.10" apply false
    // Used only for its public API reader.
    id("org.jetbrains.kotlinx.binary-compatibility-validator") version "0.18.1" apply false
}

// The Android library always has the same version as the web package.
val releaseVersion = (JsonSlurper().parse(file("../../package.json")) as Map<*, *>)["version"] as String
val releaseDirectory = layout.buildDirectory.dir("release")

project(":gc-ui-compose") {
    group = "com.goreecloud.ui"
    version = releaseVersion
    apply(plugin = "maven-publish")
    extensions.configure<PublishingExtension> {
        repositories { maven { name = "local"; url = uri(releaseDirectory.map { it.dir("maven") }) } }
        publications.register<MavenPublication>("release") {
            artifactId = "gc-ui-compose"
            pom {
                name.set("GoreeCloud UI for Android")
                description.set("GoreeCloud UI theme and Material 3 Expressive components for Jetpack Compose")
                url.set("https://github.com/GoreeCloud/gc-ui")
                licenses { license { name.set("MIT"); url.set("https://github.com/GoreeCloud/gc-ui/blob/main/LICENSE") } }
                scm { url.set("https://github.com/GoreeCloud/gc-ui") }
            }
        }
    }
    // The Android plugin adds this component late, so wait for it.
    components.matching { it.name == "release" }.all {
        val component = this
        extensions.getByType<PublishingExtension>().publications.named<MavenPublication>("release") { from(component) }
    }
}

// Builds the exact files a GitHub release would carry. It publishes nothing.
tasks.register<Sync>("releaseFiles") {
    dependsOn(":gc-ui-compose:publishReleasePublicationToLocalRepository")
    from(releaseDirectory.map { it.dir("maven/com/goreecloud/ui/gc-ui-compose/$releaseVersion") }) {
        include("*.aar", "*.jar", "*.module", "*.pom")
    }
    into(releaseDirectory.map { it.dir("files/v$releaseVersion") })
}

val apiFile = file("gc-ui-compose/api/gc-ui-compose.api")
val releaseAar = releaseDirectory.map { it.file("files/v$releaseVersion/gc-ui-compose-$releaseVersion.aar") }

// Reads the public API from the finished library, so it describes what apps really get.
fun publicApi(aar: File): String {
    val classes = File.createTempFile("gc-ui-compose", ".jar")
    try {
        ZipFile(aar).use { zip ->
            zip.getInputStream(zip.getEntry("classes.jar")).use { input ->
                classes.outputStream().use { input.copyTo(it) }
            }
        }
        return buildString {
            JarFile(classes).use { it.loadApiFromJvmClasses() }.filterOutNonPublic().dump(this)
        }.trimEnd() + "\n"
    } finally {
        classes.delete()
    }
}

tasks.register("writeApi") {
    description = "Rewrites the public API list. Review every changed line."
    dependsOn("releaseFiles")
    doLast {
        apiFile.parentFile.mkdirs()
        apiFile.writeText(publicApi(releaseAar.get().asFile))
    }
}

tasks.register("checkApi") {
    description = "Fails when the library's public API differs from the reviewed list."
    dependsOn("releaseFiles")
    doLast {
        val actual = publicApi(releaseAar.get().asFile)
        val expected = if (apiFile.exists()) apiFile.readText() else ""
        if (actual != expected) {
            val now = actual.lines().toSet()
            val before = expected.lines().toSet()
            (before - now).forEach { println("- $it") }
            (now - before).forEach { println("+ $it") }
            throw GradleException("The public API changed. Review it, then run :writeApi and commit ${apiFile.name}.")
        }
    }
}
