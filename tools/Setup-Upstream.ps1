[CmdletBinding()]
param([switch]$VerifyOnly)

Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'
$projectRoot = Split-Path -Parent $PSScriptRoot
$pin = Get-Content -Raw -LiteralPath (Join-Path $projectRoot 'upstream/mechanica.lock.json') | ConvertFrom-Json
$target = Join-Path $projectRoot $pin.checkoutPath

function Invoke-Git {
    param([string[]]$GitArgs)
    & git @GitArgs
    if ($LASTEXITCODE -ne 0) { throw 'Git command failed; existing files have been preserved.' }
}

if (-not (Test-Path -LiteralPath $target)) {
    if ($VerifyOnly) { throw 'Pinned checkout is absent. Run tools/Setup-Upstream.ps1 with network access.' }
    Invoke-Git -GitArgs @('clone', '--config', 'core.autocrlf=false', '--no-checkout', '--', $pin.repository, $target)
} else {
    if (-not (Test-Path -LiteralPath (Join-Path $target '.git'))) {
        throw 'Target exists without its own Git metadata. Preserve it and choose a separate checkout before retrying.'
    }
    $actualRoot = & git -C $target rev-parse --show-toplevel
    if ($LASTEXITCODE -ne 0 -or [IO.Path]::GetFullPath($actualRoot) -ne [IO.Path]::GetFullPath($target)) {
        throw 'Target is not the expected independent repository.'
    }
    $remote = & git -C $target remote get-url origin
    if ($LASTEXITCODE -ne 0 -or $remote -ne $pin.repository) { throw 'Origin differs from the pinned public repository.' }
    $changes = & git -C $target status --porcelain --untracked-files=all
    if ($LASTEXITCODE -ne 0 -or $changes) { throw 'Upstream has local changes. Preserve them before switching revisions.' }
}

if (-not $VerifyOnly) {
    & git -C $target rev-parse --verify --quiet "$($pin.commit)^{commit}" | Out-Null
    if ($LASTEXITCODE -ne 0) { Invoke-Git -GitArgs @('-C', $target, 'fetch', 'origin', $pin.commit) }
    Invoke-Git -GitArgs @('-C', $target, 'checkout', '--detach', $pin.commit)
}
$head = & git -C $target rev-parse HEAD
if ($LASTEXITCODE -ne 0 -or $head -ne $pin.commit) { throw 'Checkout HEAD does not match the pin.' }
$lockHash = (Get-FileHash -LiteralPath (Join-Path $target 'package-lock.json') -Algorithm SHA256).Hash.ToLowerInvariant()
if ($lockHash -ne $pin.packageLockSha256) { throw 'package-lock.json bytes differ from the reviewed revision.' }
$licenseHash = & git -C $target hash-object --no-filters LICENSE
if ($LASTEXITCODE -ne 0 -or $licenseHash -ne '56f7a6c83c8c8e7c5fd201af8fc9d114161e427f') { throw 'LICENSE bytes differ from the reviewed revision.' }
Write-Output "Verified Mechanica HEAD $head, dependency lock and MIT license. Dependencies are a separate step; see docs/SETUP.md."
