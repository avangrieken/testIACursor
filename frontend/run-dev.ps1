# The Accordion Digital Muse - Frontend (solo)
# Ejecutar: .\run-dev.ps1
# Luego abrir: http://localhost:3001

$ErrorActionPreference = "Stop"
Set-Location $PSScriptRoot
if (-not (Test-Path node_modules)) { npm install }
Write-Host "Iniciando frontend en http://localhost:3001 ..."
node server.js
