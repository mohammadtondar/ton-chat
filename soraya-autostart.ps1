# soraya-autostart.ps1
# Launcher used by the "Soraya Autostart" scheduled task at logon.
# Starts SillyTavern and the local DNS server only if they are not already running,
# so a manual start + the task don't collide on the same ports.

$ErrorActionPreference = 'SilentlyContinue'

$node      = 'C:\Program Files\nodejs\node.exe'
$stDir     = 'C:\Users\TONDAR\Documents\ton chat\SillyTavern-8001'
$dnsScript = 'C:\Users\TONDAR\Documents\ton chat\soraya-dns-server.js'
$log       = 'C:\Users\TONDAR\AppData\Local\Temp\qoderwork\soraya-autostart.log'

# All node.exe processes except GapGPT's internal REPL.
$nodes = @(Get-CimInstance Win32_Process -Filter "Name='node.exe'" | Where-Object { $_.CommandLine -notmatch 'GapGPT' })

$stRunning  = @($nodes | Where-Object { $_.CommandLine -match 'server\.js' -and $_.CommandLine -notmatch 'soraya-dns' })
$dnsRunning = @($nodes | Where-Object { $_.CommandLine -match 'soraya-dns-server\.js' })

if ($stRunning.Count -eq 0) {
    Start-Process -FilePath $node -ArgumentList 'server.js' -WorkingDirectory $stDir -WindowStyle Hidden
}
if ($dnsRunning.Count -eq 0) {
    Start-Process -FilePath $node -ArgumentList "`"$dnsScript`"" -WindowStyle Hidden
}

Add-Content -Path $log -Value ("{0}  started ST={1} DNS={2}" -f (Get-Date -Format s), ($stRunning.Count -eq 0), ($dnsRunning.Count -eq 0))
