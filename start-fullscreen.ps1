# Opens creepy-eyes.js full screen on every monitor (Windows Terminal required).
#   -Red        red eyes
#   -Install    also start it at every Windows sign-in (add -Red for red eyes)
#   -Uninstall  stop starting it at sign-in
param([switch]$Red, [switch]$Install, [switch]$Uninstall)

$link = Join-Path ([Environment]::GetFolderPath('Startup')) 'creepy-eyes.lnk'

if ($Uninstall) {
    if (Test-Path -LiteralPath $link) { Remove-Item -LiteralPath $link }
    "Autostart removed: $link"
    return
}
if ($Install) {
    $s = (New-Object -ComObject WScript.Shell).CreateShortcut($link)
    $s.TargetPath = "$env:SystemRoot\System32\WindowsPowerShell\v1.0\powershell.exe"
    $s.Arguments = "-NoProfile -WindowStyle Hidden -ExecutionPolicy Bypass -File `"$PSCommandPath`""
    if ($Red) { $s.Arguments += ' -Red' }
    $s.WorkingDirectory = $PSScriptRoot
    $s.WindowStyle = 7
    $s.Save()
    "Autostart added: $link"
    return
}

Add-Type -AssemblyName System.Windows.Forms
$node = (Get-Command node -ErrorAction Stop).Source
$eyes = Join-Path $PSScriptRoot 'creepy-eyes.js'
$flags = if ($Red) { '--all --red' } else { '--all' }
# The primary monitor goes last, so its window has the keyboard.
foreach ($m in [System.Windows.Forms.Screen]::AllScreens | Sort-Object Primary) {
    $x = $m.Bounds.X + 200
    $y = $m.Bounds.Y + 150
    Start-Process wt.exe "-w new --pos=$x,$y --fullscreen new-tab --title `"creepy eyes`" `"$node`" `"$eyes`" $flags"
    Start-Sleep -Milliseconds 900
}
