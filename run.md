$env:ANDROID_HOME = "C:\Android\Sdk"
$env:ANDROID_SDK_ROOT = "C:\Android\Sdk"
$env:Path += ";C:\Android\Sdk\platform-tools;C:\Android\Sdk\emulator"
$env:Path += ";C:\Android\Sdk\platform-tools"

echo $env:ANDROID_HOME

adb version
adb devices
