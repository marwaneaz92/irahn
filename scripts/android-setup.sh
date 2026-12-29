#!/usr/bin/env bash
# Runs in GitHub Actions right after "npx cap add android": applies Irahn icons, splash, permissions, version and signing key.
set -euo pipefail
RES=android/app/src/main/res; M=android/app/src/main/AndroidManifest.xml
cp -r android-res/. "$RES/"
rm -f "$RES/drawable-v24/ic_launcher_foreground.xml"
for P in SCHEDULE_EXACT_ALARM USE_EXACT_ALARM VIBRATE; do
  grep -q "android.permission.$P" "$M" || sed -i "s#</manifest>#    <uses-permission android:name=\"android.permission.$P\" />\n</manifest>#" "$M"
done
sed -i "s/versionCode 1/versionCode ${GITHUB_RUN_NUMBER:-1}/" android/app/build.gradle
mkdir -p "$HOME/.android" && cp android-signing/debug.keystore "$HOME/.android/debug.keystore"
echo "Irahn Android setup done"
