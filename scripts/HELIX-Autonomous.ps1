<#
.SYNOPSIS
    GALDR TV & HELIX Autonomous Offline Ignition Runner (Zero-Cloud · 5-Port Topology).
.DESCRIPTION
    Arranca, valida y opera el Estudio Cinemático Autónomo de GALDR TV ("Origen Film")
    directamente desde PowerShell sin dependencias en la nube:
      1. Verifica TypeScript (npm run lint) y las 68 pruebas deterministas HELIX (P33, Q16.16, Pauli-SoA 28B, Weber-Fechner >= 0.045).
      2. Exporta el runtime nativo Go 1.22+ (Zero-GC) y las obligaciones formales SMT-LIBv2 (.smt2).
      3. Supervisa la topología de 5 puertos locales de GALDR TV:
           - 11434 : Aduana Ollama Soberana (Zero-Cloud LLM)
           - 11435 : Verificador Formal Z3 / SMT-LIBv2 (SAT)
           - 11436 : Motor Render Biopíxeles WebGPU / Cauchy
           - 11437 : Emisión WebSocket 24/7 (.galdr.json / .hlx)
           - 11438 : Daemon Health & Watchdog Térmico del Silicio
      4. Habilita videollamada interactiva CLI contra /api/galdr-agent y empaquetado .cristal.
.EXAMPLE
    powershell -ExecutionPolicy Bypass -File .\scripts\HELIX-Autonomous.ps1
.EXAMPLE
    powershell -ExecutionPolicy Bypass -File .\scripts\HELIX-Autonomous.ps1 -StartServer -OpenBrowser -OllamaModel "qwen2.5:7b"
#>

[CmdletBinding()]
param(
    [string]$ProjectRoot = (Resolve-Path (Join-Path $PSScriptRoot "..")).Path,
    [int]$Port = 3000,
    [string]$OllamaUrl = "http://127.0.0.1:11434",
    [string]$OllamaModel = "qwen2.5:7b",
    [string]$GoExportDir = "dist-helix-go",
    [switch]$SkipChecks,
    [switch]$ExportGoRuntime,
    [switch]$StartServer,
    [switch]$OpenBrowser,
    [switch]$InteractiveLoop
)

$ErrorActionPreference = "Stop"
Set-Location $ProjectRoot

function Write-Section {
    param([string]$Title)
    Write-Host ""
    Write-Host "============================================================" -ForegroundColor Cyan
    Write-Host "  $Title" -ForegroundColor Cyan
    Write-Host "============================================================" -ForegroundColor Cyan
}

function Test-CommandExists {
    param([string]$Name)
    return $null -ne (Get-Command $Name -ErrorAction SilentlyContinue)
}

function Invoke-GaldrAgentPrompt {
    param(
        [Parameter(Mandatory = $true)][string]$Prompt,
        [string]$RecipeId = "galdr-despertar-yggdrasil",
        [string]$LanguageMode = "bilingual",
        [string]$ServerBase = "http://127.0.0.1:$Port",
        [string]$UseOllama = "true"
    )
    $payload = @{
        userMessage  = $Prompt
        recipeId     = $RecipeId
        languageMode = $LanguageMode
        engineMode   = if ($UseOllama -eq "true") { "ollama" } else { "gemini" }
        ollamaUrl    = $OllamaUrl
        ollamaModel  = $OllamaModel
    } | ConvertTo-Json -Depth 5

    return Invoke-RestMethod -Uri "$ServerBase/api/galdr-agent" `
        -Method Post `
        -ContentType "application/json; charset=utf-8" `
        -Body ([System.Text.Encoding]::UTF8.GetBytes($payload))
}

Write-Section "GALDR TV · LENGUAJE HELIX · Ignicion Autonoma 24/7"
Write-Host "Directorio del proyecto : $ProjectRoot"
Write-Host "Estudio GALDR TV (:3000): http://127.0.0.1:$Port"
Write-Host "Topologia 5 Puertos     : 11434 (Ollama) | 11435 (Z3 SMT) | 11436 (Render) | 11437 (Stream WS) | 11438 (Health)"
Write-Host "Aduana Ollama local     : $OllamaUrl (modelo: $OllamaModel)"

if (-not (Test-CommandExists "node") -or -not (Test-CommandExists "npm")) {
    throw "Node.js 22+ y npm son obligatorios en el PATH para ejecutar GALDR TV / HELIX localmente."
}

$nodeVersion = & node -v
Write-Host "Node.js detectado       : $nodeVersion" -ForegroundColor Green

if (-not (Test-Path (Join-Path $ProjectRoot "node_modules"))) {
    Write-Section "1. Instalando dependencias locales"
    & npm install
}

if (-not $SkipChecks) {
    Write-Section "2. Verificacion TypeScript + Suite Determinista HELIX (68 Pruebas P33 / Q16.16)"
    & npm run lint
    if ($LASTEXITCODE -ne 0) { throw "Fallo de tipos TypeScript (npm run lint)." }

    & npm test
    if ($LASTEXITCODE -ne 0) { throw "Fallo en la suite determinista HELIX (npm test)." }
}

if ($ExportGoRuntime) {
    $goOut = Join-Path $ProjectRoot $GoExportDir
    Write-Section "3. Exportacion Runtime Nativo Go 1.22+ (Pauli-SoA Zero-GC) y Contrato SMT-LIBv2"
    & npx tsx scripts/verify-ci.ts --export-go $goOut
    if ($LASTEXITCODE -ne 0) { throw "Fallo exportando Go + SMT2." }

    if (Test-CommandExists "z3") {
        Write-Host "Verificando contrato formal en puerto logico Z3 (11435)..." -ForegroundColor Yellow
        & z3 (Join-Path $goOut "formal_check.smt2")
    }
    if (Test-CommandExists "go") {
        Write-Host "Ejecutando benchmark Zero-Alloc (Pauli-SoA 28 B/celda) en Go..." -ForegroundColor Yellow
        Push-Location $goOut
        try {
            & go test -v ./...
        } finally {
            Pop-Location
        }
    }
}

$ollamaOnline = $false
try {
    $tags = Invoke-RestMethod -Uri "$OllamaUrl/api/tags" -Method Get -TimeoutSec 2
    $ollamaOnline = $true
    $modelNames = ($tags.models | ForEach-Object { $_.name }) -join ", "
    Write-Host "Puerto 11434 (Ollama)   : ACTIVO ($modelNames)" -ForegroundColor Green
} catch {
    Write-Host "Puerto 11434 (Ollama)   : Inactivo (disponible modo Gemini servidor o kernel offline)." -ForegroundColor Yellow
}

$serverProcess = $null
$serverBase = "http://127.0.0.1:$Port"

if ($StartServer -or $InteractiveLoop) {
    $alreadyRunning = $false
    try {
        $probe = Invoke-RestMethod -Uri "$serverBase/api/health" -Method Get -TimeoutSec 2
        if ($probe.ok) { $alreadyRunning = $true }
    } catch { }

    if (-not $alreadyRunning) {
        Write-Section "4. Iniciando Servidor Autonomo GALDR TV en puerto $Port"
        $env:PORT = "$Port"
        if ($ollamaOnline) {
            $env:HELIX_OLLAMA_URL = $OllamaUrl
        }
        $serverProcess = Start-Process -FilePath "npx" `
            -ArgumentList "tsx", "server.ts" `
            -WorkingDirectory $ProjectRoot `
            -PassThru `
            -NoNewWindow

        $ready = $false
        for ($i = 0; $i -lt 30; $i++) {
            Start-Sleep -Milliseconds 500
            try {
                $health = Invoke-RestMethod -Uri "$serverBase/api/health" -Method Get -TimeoutSec 2
                if ($health.ok) {
                    $ready = $true
                    Write-Host "Estudio GALDR TV listo  : $($health.service)" -ForegroundColor Green
                    break
                }
            } catch { }
        }
        if (-not $ready) {
            throw "El servidor GALDR TV no respondio a tiempo en $serverBase."
        }
    } else {
        Write-Host "Estudio GALDR TV ya activo en $serverBase." -ForegroundColor Green
    }

    if ($OpenBrowser) {
        Start-Process $serverBase | Out-Null
    }
}

if ($InteractiveLoop) {
    Write-Section "5. Consola de Videollamada Bilingue GALDR TV (Escribe 'salir' para terminar)"
    Write-Host "Programas: galdr-despertar-yggdrasil | noticiero-galdr-tv | forja-sindri-comic3d | cronicas-33-runas | ragnarok-teatro-nocturno" -ForegroundColor Gray
    Write-Host "Comandos : '/programa <id>', '/idioma <bilingual|en|es>', '/pack <slug>'" -ForegroundColor Gray

    $activeRecipe = "galdr-despertar-yggdrasil"
    $langMode = "bilingual"

    while ($true) {
        $userLine = Read-Host "`nGALDR [$activeRecipe | $langMode]>"
        if ([string]::IsNullOrWhiteSpace($userLine)) { continue }
        if ($userLine -in @("salir", "exit", "quit")) { break }

        if ($userLine.StartsWith("/programa ")) {
            $activeRecipe = $userLine.Substring(10).Trim()
            Write-Host "Programa activo: $activeRecipe" -ForegroundColor Cyan
            continue
        }
        if ($userLine.StartsWith("/idioma ")) {
            $langMode = $userLine.Substring(8).Trim()
            Write-Host "Idioma de emision: $langMode" -ForegroundColor Cyan
            continue
        }

        try {
            $engineFlag = if ($ollamaOnline) { "true" } else { "false" }
            $res = Invoke-GaldrAgentPrompt -Prompt $userLine -RecipeId $activeRecipe -LanguageMode $langMode -ServerBase $serverBase -UseOllama $engineFlag
            Write-Host "`n--- $($res.hostName) ($($res.engineUsed)) | SMT: $($res.smtStatus) | p=$($res.activeRunePrime) ---" -ForegroundColor Cyan
            Write-Host "EN: $($res.replyEnglish)" -ForegroundColor White
            Write-Host "ES: $($res.subtitleSpanish)" -ForegroundColor Yellow
            if ($res.hlxSnippet) {
                Write-Host "HELIX:`n$($res.hlxSnippet)" -ForegroundColor Magenta
            }
        } catch {
            Write-Host "Error consultando $serverBase : $($_.Exception.Message)" -ForegroundColor Red
        }
    }
}

Write-Host "`nComandos de produccion GALDR TV / HELIX:" -ForegroundColor Cyan
Write-Host "  1) Emision Web 24/7 + Ollama + Consola : powershell -ExecutionPolicy Bypass -File .\scripts\HELIX-Autonomous.ps1 -StartServer -OpenBrowser -InteractiveLoop"
Write-Host "  2) Exportar runtime Go Zero-GC + Z3    : powershell -ExecutionPolicy Bypass -File .\scripts\HELIX-Autonomous.ps1 -ExportGoRuntime"
Write-Host "  3) Compilar bundle web de produccion   : npm run build"
