# Only run on a fresh GitHub-hosted machine. Never replace a player's installation.
$ErrorActionPreference = 'Stop'
if ($env:GITHUB_ACTIONS -ne 'true' -or $env:RUNNER_ENVIRONMENT -ne 'github-hosted' -or !$env:RUNNER_TEMP) {
  throw 'Installer checks require a disposable GitHub-hosted runner.'
}
$version = (Get-Content package.json -Raw | ConvertFrom-Json).version
function Get-GameVaultRegistration {
  $paths = @(
    'HKCU:\Software\Microsoft\Windows\CurrentVersion\Uninstall\*',
    'HKCU:\Software\WOW6432Node\Microsoft\Windows\CurrentVersion\Uninstall\*',
    'HKLM:\Software\Microsoft\Windows\CurrentVersion\Uninstall\*',
    'HKLM:\Software\WOW6432Node\Microsoft\Windows\CurrentVersion\Uninstall\*'
  )
  Get-ItemProperty -Path $paths -ErrorAction SilentlyContinue |
    Where-Object { $_.DisplayName -like 'GameVault*' }
}

function Get-PeMachine([string]$Path) {
  $reader = [IO.BinaryReader]::new([IO.File]::OpenRead($Path))
  try {
    $reader.BaseStream.Position = 60
    $reader.BaseStream.Position = $reader.ReadInt32() + 4
    return $reader.ReadUInt16()
  } finally {
    $reader.Dispose()
  }
}

foreach ($arch in 'x64','x86') {
  $dir = Join-Path $env:RUNNER_TEMP "GameVault-$arch"
  if ((Test-Path -LiteralPath $dir) -or (Get-GameVaultRegistration)) { throw 'Existing installation detected' }
  $file = (Resolve-Path "release/v$version/GameVault-Setup-$version-$arch.exe").Path
  $installed = Start-Process -FilePath $file -ArgumentList "/S /currentuser /D=$dir" -WindowStyle Hidden -Wait -PassThru
  if ($installed.ExitCode -ne 0) { throw "Installation failed for $arch" }
  $uninstaller = Join-Path $dir 'Uninstall GameVault.exe'
  $entry = Get-GameVaultRegistration | Where-Object { $_.UninstallString -like "*$uninstaller*" }
  if (!$entry -or $entry.DisplayVersion -ne $version -or !(Test-Path -LiteralPath $uninstaller)) {
    throw "Missing Windows uninstall registration for $arch"
  }
  $machine = if ($arch -eq 'x64') { 0x8664 } else { 0x014c }
  foreach ($exe in 'GameVault.exe','resources\bin\aria2c.exe') {
    if ((Get-PeMachine (Join-Path $dir $exe)) -ne $machine) { throw "Wrong CPU for $exe ($arch)" }
  }
  foreach ($resource in 'app.asar','app-update.yml','bin\7zr.exe') {
    if (!(Test-Path -LiteralPath "$dir\resources\$resource")) { throw "Missing $resource" }
  }
  $uninstalled = Start-Process -FilePath $uninstaller -ArgumentList '/S /currentuser' -WindowStyle Hidden -Wait -PassThru
  if ($uninstalled.ExitCode -ne 0 -or (Test-Path -LiteralPath "$dir\GameVault.exe") -or (Get-GameVaultRegistration)) {
    throw "Uninstall failed for $arch"
  }
  Write-Host "Verified $arch installation, Windows registration and uninstallation"
}
