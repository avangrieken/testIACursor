# The Accordion Digital Muse - Backend (Clojure)
# Ejecutar desde la raíz del proyecto o desde backend/
# Requiere: Leiningen (lein). Si no está en PATH, usa C:\Users\AVM1\lein.bat

$ErrorActionPreference = "Stop"
$scriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
Set-Location $scriptDir

# Forzar puerto 3000 (el frontend hace proxy a este puerto)
$env:PORT = "3000"

$lein = "lein"
if (-not (Get-Command lein -ErrorAction SilentlyContinue)) {
  $lein = "C:\Users\AVM1\lein.bat"
  if (-not (Test-Path $lein)) { $lein = "$env:USERPROFILE\lein.bat" }
}
Write-Host "Iniciando backend en http://localhost:3000 ..."
& $lein with-profile dev run
