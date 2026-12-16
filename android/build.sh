#!/bin/sh
# Đóng gói APK trên Ubuntu/Debian. Cần: aapt apksigner zipalign android-sdk-platform-23 dalvik-exchange, JDK
# Cách dùng: KEYSTORE=/duong/dan/pdsyun.keystore KEYPASS=matkhau sh android/build.sh
set -e
cd "$(dirname "$0")"
JAR=/usr/lib/android-sdk/platforms/android-23/android.jar
OUT=$(mktemp -d)
mkdir "$OUT/classes"
javac --release 8 -classpath "$JAR" -d "$OUT/classes" src/vn/pdsyun/app/*.java
dalvik-exchange --dex --min-sdk-version=23 --output="$OUT/classes.dex" "$OUT/classes"
aapt package -f -M AndroidManifest.xml -S res -I "$JAR" -F "$OUT/app.apk"
(cd "$OUT" && aapt add app.apk classes.dex >/dev/null)
zipalign -f -p 4 "$OUT/app.apk" "$OUT/aligned.apk"
apksigner sign --ks "$KEYSTORE" --ks-pass "pass:$KEYPASS" --out ../PD-Syun.apk "$OUT/aligned.apk"
rm -rf "$OUT"
echo "Xong: PD-Syun.apk"
