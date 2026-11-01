param(
    [string]$AdbPath,
    [string]$Serial,
    [int]$Port = 5173,
    [switch]$OpenBrowser
)
$ErrorActionPreference = 'Stop'
$projectRoot = [IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..'))
if (-not $AdbPath) {
    $localAdb = Join-Path $projectRoot '.local\android-tools\platform-tools\adb.exe'
    if (Test-Path -LiteralPath $localAdb) { $AdbPath = $localAdb }
    else { $command = Get-Command adb.exe -ErrorAction SilentlyContinue; if ($command) { $AdbPath = $command.Source } }
}
if (-not $AdbPath -or -not (Test-Path -LiteralPath $AdbPath -PathType Leaf)) {
    throw 'ADB not found. Obtain Android Platform Tools from https://developer.android.com/tools/releases/platform-tools and pass -AdbPath with the extracted adb.exe path. No Android Studio or APK install is required.'
}
if ($Port -lt 1024 -or $Port -gt 65535) { throw 'Port must be between 1024 and 65535.' }
$deviceLines = @(& $AdbPath devices -l)
if ($LASTEXITCODE -ne 0) { throw 'adb devices failed.' }
$devices = @($deviceLines | Where-Object { $_ -match '^\S+\s+(device|unauthorized|offline)\b' })
if ($Serial) { $devices = @($devices | Where-Object { ($_ -split '\s+')[0] -eq $Serial }) }
if (-not $devices.Count) { throw 'No connected device. Connect Quest by a USB data cable, enable Developer Mode, put on the headset and allow USB debugging, then rerun.' }
if ($devices.Count -ne 1) { throw 'More than one device is connected. Pass -Serial for the Quest; no device was selected automatically.' }
$parts = $devices[0] -split '\s+'
if ($parts[1] -eq 'unauthorized') { throw 'Quest is unauthorized. Put on the headset and approve USB debugging for this computer, then rerun.' }
if ($parts[1] -ne 'device') { throw 'Device is offline. Reconnect the cable and check the headset.' }
$targetSerial = $parts[0]
& $AdbPath -s $targetSerial reverse "tcp:$Port" "tcp:$Port"
if ($LASTEXITCODE -ne 0) { throw 'USB port reverse failed. Do not use insecure-origin flags as a workaround.' }
& $AdbPath -s $targetSerial reverse --list
if ($LASTEXITCODE -ne 0) { throw 'Could not verify port reverse.' }
Write-Output "Quest URL: http://localhost:$Port/"
Write-Output 'Open that exact localhost URL in Meta Quest Browser. The USB-forwarded loopback origin is a potentially trustworthy secure context; no certificate bypass or LAN HTTP origin is used.'
if ($OpenBrowser) {
    & $AdbPath -s $targetSerial shell am start -a android.intent.action.VIEW -d "http://localhost:$Port/"
    if ($LASTEXITCODE -ne 0) { throw 'Open the URL manually in Meta Quest Browser.' }
}
