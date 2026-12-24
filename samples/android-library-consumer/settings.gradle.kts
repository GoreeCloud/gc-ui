pluginManagement { repositories { google(); mavenCentral(); gradlePluginPortal() } }

// Same layout as a GitHub release, so this checks the way an app would really download the library.
// For a published release the address is https://github.com/GoreeCloud/gc-ui/releases/download
val releaseFiles = providers.gradleProperty("gcUiReleases").get()

dependencyResolutionManagement {
    repositoriesMode.set(RepositoriesMode.FAIL_ON_PROJECT_REPOS)
    repositories {
        google()
        mavenCentral()
        exclusiveContent {
            forRepository {
                ivy {
                    url = uri(releaseFiles)
                    patternLayout { artifact("v[revision]/[artifact]-[revision](-[classifier]).[ext]") }
                    metadataSources { gradleMetadata() }
                }
            }
            filter { includeModule("com.goreecloud.ui", "gc-ui-compose") }
        }
    }
}
rootProject.name = "GoreeCloudUILibraryConsumer"
include(":app")
