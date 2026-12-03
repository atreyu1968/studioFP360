# Windows distribution smoke test: execute the real NSIS installer and portable wrapper.
$ErrorActionPreference = 'Stop'
$root = Join-Path $env:RUNNER_TEMP ('studio-dist-' + [guid]::NewGuid().ToString('N'))
$install = Join-Path $root 'installed'
$portable = Join-Path $root 'portable'
$profile = Join-Path $root 'profile'
New-Item -ItemType Directory -Force -Path $root,$portable,$profile | Out-Null
$setup = @(Get-ChildItem dist -File -Filter '*-setup.exe')
$wrapper = @(Get-ChildItem dist -File -Filter '*-portable.exe')
if ($setup.Count -ne 1 -or $wrapper.Count -ne 1) { throw 'Faltan ejecutables de distribución' }
$env:APPDATA = Join-Path $root 'appdata'
New-Item -ItemType Directory -Force -Path $env:APPDATA | Out-Null
Remove-Item Env:PORTABLE_EXECUTABLE_DIR -ErrorAction SilentlyContinue
function Wait-Workspace([string]$file) {
  $until = (Get-Date).AddSeconds(90)
  do {
    if (Test-Path $file) {
      try {
        $data = Get-Content -Raw -LiteralPath $file | ConvertFrom-Json
        if ($data.schemaVersion -eq '1.0' -and $null -ne $data.project) { return $data }
      } catch {}
    }
    Start-Sleep -Milliseconds 500
  } while ((Get-Date) -lt $until)
  throw "No se creó un espacio de trabajo válido: $file"
}
function Stop-Studio([string]$scope) {
  $running = @(Get-CimInstance Win32_Process | Where-Object {
    $_.Name -eq 'AulaFP360 Studio.exe' -and $_.CommandLine -like "*$scope*" -and $_.CommandLine -notmatch '--type='
  })
  foreach ($p in $running) {
    $proc = Get-Process -Id $p.ProcessId -ErrorAction SilentlyContinue
    if ($proc) {
      # Workspace creation can precede ready-to-show. Wait for a real top-level window
      # instead of sending WM_CLOSE to a process that has not created its window yet.
      $until = (Get-Date).AddSeconds(30)
      $sent = $false
      do {
        $proc.Refresh()
        if ($proc.HasExited) { break }
        if ($proc.MainWindowHandle -ne [IntPtr]::Zero) {
          $sent = $proc.CloseMainWindow()
          if ($sent) { break }
        }
        Start-Sleep -Milliseconds 250
      } while ((Get-Date) -lt $until)
      if (-not $proc.HasExited -and (-not $sent -or -not $proc.WaitForExit(30000))) {
        Write-Host "Cierre: PID $($p.ProcessId), WM_CLOSE enviado=$sent, ventana=$($proc.MainWindowHandle)"
        Stop-Process -Id $p.ProcessId -Force
        throw 'La aplicación no se cerró correctamente'
      }
    }
  }
}
try {
  # NSIS /D must be the final argument; no quotes in its value.
  $p = Start-Process -FilePath $setup[0].FullName -ArgumentList "/S /D=$install" -PassThru -Wait
  if ($p.ExitCode -ne 0) { throw "Falló instalación NSIS: $($p.ExitCode)" }
  $exe = Join-Path $install 'AulaFP360 Studio.exe'
  if (-not (Test-Path $exe)) { throw 'No se encontró la aplicación instalada' }
  $env:STUDIO_AUDIT_EXE = $exe
  $env:STUDIO_AUDIT_MODE = 'local'
  node tests/desktop-audit.cjs
  if ($LASTEXITCODE -ne 0) { throw 'Falló auditoría de la aplicación instalada' }
  Remove-Item Env:STUDIO_AUDIT_EXE,Env:STUDIO_AUDIT_MODE -ErrorAction SilentlyContinue

  $portableExe = Join-Path $portable $wrapper[0].Name
  Copy-Item $wrapper[0].FullName $portableExe
  $portableProfile = Join-Path $profile 'portable'
  $workspace = Join-Path $portable 'AulaFP360-datos/workspace.json'
  $launchArgs = "--user-data-dir=""$portableProfile"""
  $p = Start-Process -FilePath $portableExe -ArgumentList $launchArgs -PassThru
  $data = Wait-Workspace $workspace
  Stop-Studio $portableProfile
  if (-not $p.WaitForExit(30000)) { Stop-Process -Id $p.Id -Force; throw 'El lanzador portable no finalizó' }
  $data | Add-Member -NotePropertyName 'auditPortableMarker' -NotePropertyValue 'preservado' -Force
  $data | ConvertTo-Json -Depth 100 -Compress | Set-Content -LiteralPath $workspace -Encoding utf8NoBOM
  # A previous backup is not evidence that the new executable reopened and saved.
  Remove-Item -LiteralPath ($workspace + '.bak') -ErrorAction SilentlyContinue
  $p = Start-Process -FilePath $portableExe -ArgumentList $launchArgs -PassThru
  $until = (Get-Date).AddSeconds(90)
  do {
    Start-Sleep -Milliseconds 500
    $saved = Get-Item -LiteralPath $workspace
    $bak = Test-Path ($workspace + '.bak')
  } until ($bak -or (Get-Date) -gt $until)
  if (-not $bak) { throw 'El portable no confirmó el segundo guardado' }
  $backup = Get-Content -Raw -LiteralPath ($workspace + '.bak') | ConvertFrom-Json
  if ($backup.auditPortableMarker -ne 'preservado') { throw 'La copia nueva no conserva el estado anterior' }
  $after = Wait-Workspace $workspace
  if ($after.auditPortableMarker -ne 'preservado') { throw 'El portable perdió el estado previo' }
  Stop-Studio $portableProfile
  if (-not $p.WaitForExit(30000)) { Stop-Process -Id $p.Id -Force; throw 'El lanzador portable no finalizó tras reapertura' }
  Write-Host 'Distribución Windows: instalación NSIS, aplicación instalada y portable real con reapertura verificados.'
} finally {
  Remove-Item Env:STUDIO_AUDIT_EXE,Env:STUDIO_AUDIT_MODE -ErrorAction SilentlyContinue
  Stop-Studio $root
}
