# Android library check

A small app that uses GoreeCloud UI for Android only as a finished library, never its source. It downloads the files
the way an app would from a GitHub release, and is shrunk like a real app. It proves the library installs, brings
Compose and Material with it, and needs no extra keep rules. It is unsigned and is not a product.

From the repository root:

    gradle -p android/material3-expressive releaseFiles
    gradle -p samples/android-library-consumer :app:assembleRelease \
      -PgcUiReleases="$PWD/android/material3-expressive/build/release/files" -PgcUiVersion=<version in package.json>
