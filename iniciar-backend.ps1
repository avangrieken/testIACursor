# Inicia el backend (API Clojure) en el puerto 3000.
# Ejecutar desde la raíz del proyecto o desde backend/
# Requiere Leiningen (lein) instalado.

$ErrorActionPreference = "Stop"
$backendDir = Join-Path $PSScriptRoot "backend"
if (-not (Test-Path $backendDir)) {
    Write-Host "No se encuentra la carpeta backend en: $PSScriptRoot"
    exit 1
}

# Asegurar que el backend use el puerto 3000 aunque tengas PORT en el entorno
$env:PORT = "3000"
Set-Location $backendDir

$lein = "lein"
if (Test-Path "C:\Users\AVM1\lein.bat") {
    $lein = "C:\Users\AVM1\lein.bat"
}

Write-Host "Iniciando backend en http://localhost:3000 (Ctrl+C para detener)..."
& $lein with-profile dev run
