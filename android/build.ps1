
# Build PoseKaro APK from repository root
$ErrorActionPreference = "Stop"
$env:Path = "C:\Program Files\Java\jdk-21\bin;" + $env:Path

function Assert-BuildStep {
    if ($LASTEXITCODE -ne 0) {
        throw "Build step failed ($LASTEXITCODE)"
    }
}

if (!(Test-Path aapt2.exe)) {
    jar xf aapt.jar aapt2.exe
    Assert-BuildStep
}

New-Item -Force -ItemType Directory -Path res/drawable-nodpi,classes,dex,outputs | Out-Null

Copy-Item -LiteralPath web/icon-192.png -Destination res/drawable-nodpi/icon.png

.\aapt2.exe compile --dir res -o res.zip
Assert-BuildStep

.\aapt2.exe link -I android.jar --manifest android/AndroidManifest.xml -o base.apk res.zip
Assert-BuildStep

javac --release 8 -classpath android.jar -d classes android/MainActivity.java
Assert-BuildStep

jar cf classes.jar -C classes .
Assert-BuildStep

java -cp r8.jar com.android.tools.r8.D8 --min-api 29 --lib android.jar --output dex classes.jar
Assert-BuildStep

python android/pack.py
Assert-BuildStep

if (!(Test-Path preview.p12)) {
    keytool -genkeypair -keyalg RSA -keysize 2048 -validity 3650 -keystore preview.p12 -alias preview -dname "CN=PoseKaro Local Preview" -storepass localprototype -storetype PKCS12
    Assert-BuildStep
}

java -cp sign.jar android/Sign.java
Assert-BuildStep

.\aapt2.exe dump badging outputs/PoseKaro.apk | Select-String "package:|Version:|launchable-activity|permission"
