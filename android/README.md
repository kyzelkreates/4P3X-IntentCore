# Android • 4P3X IntentCore™

Use JDK 17 or 21, Android platform 36, Android build tools 36.0.0, Bash, Python 3, OpenSSL, GNU shell tools, zip and unzip. Set ANDROID_HOME or supply absolute BUILD_TOOLS and ANDROID_JAR paths. Run from the project root.

```sh
python3 build.py
bash android/build.sh dist/IntentCore.html
```

Output is `android/build/IntentCore.apk` with application ID `uk.co.kyzelkreates.intentcore`. A new development key and password are created locally in android/.private on first build. Protect these files. Do not commit them. Independently signed builds cannot update each other. Use a dedicated protected signing process for public distribution.

Only embed your trusted local build. The WebView exposes native methods to the bundled page. No internet permission is requested. Begin in aeroplane mode. Check controls, size, offline behaviour and the local picker. Use only fictional text, your own device and, where supported, your own test chat. Manual observations must be recorded separately.
