#!/bin/bash
# Android 36 with JDK 17+ and Android SDK Build Tools 36, no Gradle or network.
set -euo pipefail
umask 077
page=$(realpath "${1:?Supply the offline suite HTML file}")
cd "$(dirname "$0")"
test -s "$page"
t="${BUILD_TOOLS:-${ANDROID_HOME:-}/build-tools/36.0.0}"
j="${ANDROID_JAR:-${ANDROID_HOME:-}/platforms/android-36/android.jar}"
test -x "$t/aapt2" && test -r "$j" || { echo "Set BUILD_TOOLS and ANDROID_JAR or ANDROID_HOME"; exit 1; }
mkdir -p build
tmp=$(mktemp -d "$PWD/build/work-XXXXXXXX")
trap 'rm -rf -- "$tmp"' EXIT
mkdir -p "$tmp/"{assets,classes,dex}
cp "$page" "$tmp/assets/index.html"
grep -qF "COMMUNITY &nbsp; 0.7.0" "$page" || exit 1
cp src/AndroidManifest.xml "$tmp/AndroidManifest.xml"
"$t/aapt2" compile --dir src/res -o "$tmp/resources.zip"
"$t/aapt2" link -I "$j" --min-sdk-version 26 --target-sdk-version 36 --manifest "$tmp/AndroidManifest.xml" -A "$tmp/assets" -o "$tmp/base.apk" "$tmp/resources.zip"
java -Xmx240m --module jdk.compiler/com.sun.tools.javac.Main -encoding UTF-8 -source 8 -target 8 -bootclasspath "$t/core-lambda-stubs.jar:$j" -d "$tmp/classes" src/MainActivity.java
java -Xmx300m -cp "$t/lib/d8.jar" com.android.tools.r8.D8 --min-api 26 --lib "$j" --output "$tmp/dex" "$tmp"/classes/uk/co/kyzelkreates/intentcore/*.class
(cd "$tmp/dex"; zip -q -X "$tmp/base.apk" classes.dex)
"$t/zipalign" -P 16 4 "$tmp/base.apk" "$tmp/aligned.apk"
# New private development key per local checkout. Keep .private and build out of source archives.
mkdir -p .private
if ! test -f .private/test.p12; then
    openssl rand -hex 32 > .private/pass
    keytool -genkeypair -keystore .private/test.p12 -alias intent -storetype PKCS12 -keyalg RSA -keysize 3072 -validity 3650 -storepass:file .private/pass -dname "CN=4P3X community test, O=Kyzel Kreates"
fi
"$t/apksigner" sign --ks .private/test.p12 --ks-pass file:.private/pass --ks-key-alias intent --v4-signing-enabled false --out "$tmp/IntentCore.apk" "$tmp/aligned.apk"
"$t/apksigner" verify --verbose --print-certs "$tmp/IntentCore.apk"
"$t/zipalign" -c -P 16 4 "$tmp/IntentCore.apk"
manifest=$("$t/aapt2" dump xmltree "$tmp/IntentCore.apk" --file AndroidManifest.xml)
if grep -q 'uses-permission' <<<"$manifest"; then echo 'Unexpected permission'; exit 1; fi
grep -q 'allowBackup(.*)=false' <<<"$manifest"
grep -q 'usesCleartextTraffic(.*)=false' <<<"$manifest"
unzip -p "$tmp/IntentCore.apk" assets/index.html | cmp "$page" -
mv "$tmp/IntentCore.apk" build/IntentCore.apk
sha256sum build/IntentCore.apk
