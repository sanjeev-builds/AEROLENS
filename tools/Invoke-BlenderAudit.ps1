param(
    [string]$BlenderPath = $env:AEROLENS_BLENDER_EXE,
    [string]$OutputDirectory,
    [switch]$SkipRenders,
    [ValidateSet('imported', 'source-free-v1')]
    [string]$NormalStorage = 'imported'
)
$ErrorActionPreference = 'Stop'
$projectRoot = [IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..'))
if (-not $BlenderPath) {
    $command = Get-Command blender.exe -ErrorAction SilentlyContinue
    if ($command) { $BlenderPath = $command.Source }
}
if (-not $BlenderPath) {
    $candidates = @(Get-ChildItem -Path 'C:\Program Files\Blender Foundation\Blender 4.5*\blender.exe' -ErrorAction SilentlyContinue)
    if ($candidates.Count -eq 1) { $BlenderPath = $candidates[0].FullName }
}
if (-not $BlenderPath -or -not (Test-Path -LiteralPath $BlenderPath -PathType Leaf)) {
    throw 'Blender not found. Install Blender 4.5.15 LTS Windows x64 from https://download.blender.org/release/Blender4.5/ and pass -BlenderPath with the actual blender.exe path. See docs/BLENDER_VALIDATION.md.'
}
if (-not $OutputDirectory) {
    $runStamp = [DateTime]::UtcNow.ToString('yyyyMMdd-HHmmss-UTC')
    $OutputDirectory = Join-Path $projectRoot "assets\blender\turbofan-validation-$runStamp"
}
$outputPath = [IO.Path]::GetFullPath($OutputDirectory)
$allowedRoot = [IO.Path]::GetFullPath((Join-Path $projectRoot 'assets\blender')) + [IO.Path]::DirectorySeparatorChar
if (-not $outputPath.StartsWith($allowedRoot, [StringComparison]::OrdinalIgnoreCase)) {
    throw 'OutputDirectory must be a new directory beneath assets/blender.'
}
if (Test-Path -LiteralPath $outputPath) { throw 'OutputDirectory already exists. Choose a new directory to protect prior evidence/master files.' }
$scriptPath = Join-Path $PSScriptRoot 'Blender-Audit-Turbofan.py'
$blenderArguments = @('--background', '--factory-startup', '--python-exit-code', '1', '--python', $scriptPath, '--', '--output', $outputPath)
$blenderArguments += @('--normal-storage', $NormalStorage)
if (-not $SkipRenders) { $blenderArguments += '--render' }
# Background process, no interactive window, no system configuration or installation.
& $BlenderPath @blenderArguments
if ($LASTEXITCODE -ne 0) { throw "Blender audit failed (exit $LASTEXITCODE). Inspect $outputPath\blender-audit.json; no master is approved." }
Write-Output "Automated import output: $outputPath"
Write-Output 'CANDIDATE master only: inspect the report and three images against upstream before visual approval.'
