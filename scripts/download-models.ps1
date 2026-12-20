#Requires -Version 5.1
<#
.SYNOPSIS
    Downloads the pinned «Голос» speech-recognition models from Hugging Face.

.DESCRIPTION
    Windows/PowerShell mirror of scripts/download-models.sh.

    The files are fetched from the exact revision URLs pinned in the model
    catalog (docs/MODEL_TESTS.md) and verified against their SHA-256 before
    being moved into place. Re-running is cheap: a model whose SHA-256 already
    matches is skipped. A wrong or partial download is never left behind as a
    model file (.part is removed on failure).

    By default the models go to the app data directory Tauri uses for the
    installed (non-portable) app:
        %APPDATA%\ru.golos.app\models
    Set -ModelDir (or the GOLOS_MODEL_DIR environment variable) to target
    another directory, e.g. .\Data\models for a portable installation.

    Parakeet TDT 0.6B v3 Q8_0 (~705 MB) is downloaded by default; pass -Whisper
    to also fetch Whisper Large v3 Turbo Q8_0 (~845 MB).

.PARAMETER Whisper
    Also download Whisper Large v3 Turbo Q8_0. It is much slower than Parakeet
    on CPU and is optional; Parakeet is the default and recommended model.

.PARAMETER ModelDir
    Directory to write the .gguf files into. Defaults to $env:GOLOS_MODEL_DIR
    if set, otherwise %APPDATA%\ru.golos.app\models.

.EXAMPLE
    .\scripts\download-models.ps1
    Downloads Parakeet V3 into %APPDATA%\ru.golos.app\models.

.EXAMPLE
    .\scripts\download-models.ps1 -Whisper
    Downloads Parakeet V3 and Whisper Large v3 Turbo.

.EXAMPLE
    .\scripts\download-models.ps1 -ModelDir "D:\Golos\Data\models"
    Downloads Parakeet V3 for a portable installation.

.NOTES
    Runs in Windows PowerShell 5.1 and PowerShell 7+. Uses curl.exe when
    available (Windows 10 1803+), otherwise Invoke-WebRequest. TLS 1.2 is
    enabled explicitly for Windows PowerShell 5.1.
#>
[CmdletBinding()]
param(
    [switch]$Whisper,
    [string]$ModelDir
)

$ErrorActionPreference = 'Stop'

# Windows PowerShell 5.1 still negotiates TLS 1.0/1.1 by default on older builds;
# Hugging Face requires TLS 1.2+. PowerShell 7+ already does this.
try {
    [Net.ServicePointManager]::SecurityProtocol = [Net.ServicePointManager]::SecurityProtocol -bor [Net.SecurityProtocolType]::Tls12
} catch {
    # Older .NET Framework builds that do not know Tls12 are handled by the
    # curl.exe path below anyway.
}

function Get-Sha256Hex {
    param([Parameter(Mandatory = $true)][string]$Path)
    $hash = Get-FileHash -LiteralPath $Path -Algorithm SHA256
    return $hash.Hash.ToLowerInvariant()
}

# Pinned catalog entries (mirror of scripts/download-models.sh and
# src-tauri/src/catalog/catalog.json; hashes from docs/MODEL_TESTS.md).
$models = @(
    @{
        Name   = 'parakeet-tdt-0.6b-v3-Q8_0.gguf'
        Size   = 739508576
        Sha256 = '5859f77944efcd8eafa23a6350731960b2b55b2203df51f319665c807d802cc7'
        Url    = 'https://huggingface.co/handy-computer/parakeet-tdt-0.6b-v3-gguf/resolve/85ac09ea12fc4b1112fa76810059364bc6adc9de/parakeet-tdt-0.6b-v3-Q8_0.gguf'
    }
)
if ($Whisper) {
    $models += @{
        Name   = 'whisper-large-v3-turbo-Q8_0.gguf'
        Size   = 886381728
        Sha256 = '257aa7ec9121c22c167d5e2c49e3e76b4ba0e6e27ebc13074eba0a80f8190220'
        Url    = 'https://huggingface.co/handy-computer/whisper-large-v3-turbo-gguf/resolve/18ada752005f5fddef499256f9a458d0b37a203a/whisper-large-v3-turbo-Q8_0.gguf'
    }
}

function Get-ModelFile {
    param([Parameter(Mandatory = $true)][hashtable]$Model)

    $out = Join-Path $dest $Model.Name
    if (Test-Path -LiteralPath $out) {
        if ((Get-Sha256Hex $out) -eq $Model.Sha256) {
            Write-Host "OK (already present): $($Model.Name)"
            return
        }
        Write-Host "Existing $($Model.Name) has the wrong SHA-256; re-downloading."
    }

    $part = "$out.part"
    if (Test-Path -LiteralPath $part) {
        Remove-Item -LiteralPath $part -Force
    }

    Write-Host ("Downloading {0} ({1:N0} bytes)..." -f $Model.Name, $Model.Size)
    try {
        # curl.exe ships with Windows 10 1803+ and handles large files/progress
        # better than Invoke-WebRequest; fall back to Invoke-WebRequest.
        $curlExe = Join-Path $env:SystemRoot 'System32\curl.exe'
        if (Test-Path -LiteralPath $curlExe) {
            & $curlExe -L --fail --retry 3 --retry-delay 5 --silent --show-error -o $part $Model.Url
            if ($LASTEXITCODE -ne 0) {
                throw "curl.exe exited with code $LASTEXITCODE"
            }
        } else {
            $oldProgress = $ProgressPreference
            $ProgressPreference = 'SilentlyContinue'
            try {
                Invoke-WebRequest -Uri $Model.Url -OutFile $part -UseBasicParsing
            } finally {
                $ProgressPreference = $oldProgress
            }
        }
    } catch {
        if (Test-Path -LiteralPath $part) {
            Remove-Item -LiteralPath $part -Force -ErrorAction SilentlyContinue
        }
        throw "Download failed for $($Model.Name) ($($Model.Url)): $($_.Exception.Message)"
    }

    if (-not (Test-Path -LiteralPath $part)) {
        throw "Download produced no file for $($Model.Name) ($($Model.Url))"
    }

    $got = Get-Sha256Hex $part
    if ($got -ne $Model.Sha256) {
        Remove-Item -LiteralPath $part -Force -ErrorAction SilentlyContinue
        throw "SHA-256 mismatch for $($Model.Name): got $got, expected $($Model.Sha256). The partial download was removed; retry."
    }

    if (Test-Path -LiteralPath $out) {
        Remove-Item -LiteralPath $out -Force
    }
    Move-Item -LiteralPath $part -Destination $out -Force
    Write-Host "OK: $out"
}

try {
    $appData = $env:APPDATA
    if (-not $appData) {
        $appData = [Environment]::GetFolderPath('ApplicationData')
    }
    $defaultDir = Join-Path $appData 'ru.golos.app\models'
    if ($ModelDir) {
        $dest = $ModelDir
    } elseif ($env:GOLOS_MODEL_DIR) {
        $dest = $env:GOLOS_MODEL_DIR
    } else {
        $dest = $defaultDir
    }

    Write-Host "Model directory: $dest"
    New-Item -ItemType Directory -Force -Path $dest | Out-Null

    foreach ($model in $models) {
        Get-ModelFile -Model $model
    }

    Write-Host ''
    Write-Host "Models ready in: $dest"
    if (-not $Whisper) {
        Write-Host 'Parakeet V3 installed. (Pass -Whisper to also download Whisper Large v3 Turbo.)'
    }
} catch {
    [Console]::Error.WriteLine("ERROR: $($_.Exception.Message)")
    exit 1
}
