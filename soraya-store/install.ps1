param(
    [string]$SillyTavern = 'C:\Users\TONDAR\SillyTavern',
    [ValidateSet('junction', 'copy')][string]$Mode = 'junction'
)

$ErrorActionPreference = 'Stop'

$source = [IO.Path]::GetFullPath($PSScriptRoot)
if (-not (Test-Path -LiteralPath $SillyTavern)) {
    throw "SillyTavern not found: $SillyTavern"
}

$thirdParty = [IO.Path]::GetFullPath((Join-Path $SillyTavern 'public\scripts\extensions\third-party'))
$target = [IO.Path]::GetFullPath((Join-Path $thirdParty 'soraya-store'))

if (-not $target.StartsWith($thirdParty, [StringComparison]::OrdinalIgnoreCase)) {
    throw "Unexpected install path: $target"
}
if (-not (Test-Path -LiteralPath $thirdParty)) {
    throw "Third-party extensions folder not found: $thirdParty"
}

if (Test-Path -LiteralPath $target) {
    $existing = Get-Item -LiteralPath $target -Force
    if ($existing.LinkType -eq 'Junction' -and $existing.Target -eq $source) {
        Write-Host "Already installed: $target -> $source"
        return
    }
    throw "Target already exists and was left untouched: $target"
}

if ($Mode -eq 'junction') {
    New-Item -ItemType Junction -Path $target -Target $source | Out-Null
} else {
    Copy-Item -LiteralPath $source -Destination $target -Recurse
}

Write-Host "Installed ($Mode): $target"
Write-Host 'Open SillyTavern -> Extensions -> enable the Soraya Store extension -> reload.'
