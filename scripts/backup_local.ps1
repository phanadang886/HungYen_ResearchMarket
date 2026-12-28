<#
.SYNOPSIS
    Sao luu cuc bo data/processed, metadata data/raw va file .env ra NGOAI repo.
.DESCRIPTION
    An toan: script se tu choi neu -BackupDir nam ben trong thu muc goc cua repo
    de tranh commit nham file .env / token / ban sao du lieu len Git.
.EXAMPLE
    powershell -ExecutionPolicy Bypass -File scripts/backup_local.ps1 -DryRun
    powershell -ExecutionPolicy Bypass -File scripts/backup_local.ps1
    powershell -ExecutionPolicy Bypass -File scripts/backup_local.ps1 -BackupDir "D:\backups\hungyen"
#>

[CmdletBinding()]
param(
    [string]$BackupDir = "",
    [switch]$DryRun
)

$ErrorActionPreference = "Stop"

$RepoRoot = [System.IO.Path]::GetFullPath((Join-Path $PSScriptRoot "..")).TrimEnd('\', '/')

if ([string]::IsNullOrWhiteSpace($BackupDir)) {
    $Stamp = Get-Date -Format "yyyyMMdd-HHmmss"
    $BackupDir = Join-Path $env:USERPROFILE "HungYen_ResearchMarket_Backups\$Stamp"
}

$ResolvedBackup = [System.IO.Path]::GetFullPath($BackupDir).TrimEnd('\', '/')
$RepoPrefix = $RepoRoot + [System.IO.Path]::DirectorySeparatorChar

if ($ResolvedBackup.Equals($RepoRoot, [System.StringComparison]::OrdinalIgnoreCase) -or
    $ResolvedBackup.StartsWith($RepoPrefix, [System.StringComparison]::OrdinalIgnoreCase)) {
    Write-Error "TU CHOI: Thu muc sao luu ($ResolvedBackup) nam ben trong repo ($RepoRoot). Hay chon thu muc ngoai repo de tranh lo token/.env."
    exit 1
}

$RelativeTargets = New-Object System.Collections.Generic.List[string]

$ProcessedDir = Join-Path $RepoRoot "data\processed"
if (Test-Path $ProcessedDir) {
    Get-ChildItem -Path $ProcessedDir -File | ForEach-Object {
        $RelativeTargets.Add($_.FullName.Substring($RepoRoot.Length).TrimStart('\', '/'))
    }
}

$RawDir = Join-Path $RepoRoot "data\raw"
if (Test-Path $RawDir) {
    Get-ChildItem -Path $RawDir -Recurse -File -Filter "SOURCE.md" | ForEach-Object {
        $RelativeTargets.Add($_.FullName.Substring($RepoRoot.Length).TrimStart('\', '/'))
    }
}

foreach ($OptionalRel in @(
    "data\raw\companies\companies.csv",
    "data\raw\companies\geocode_cache.json",
    "backend\.env",
    "frontend\.env",
    "scripts\.env"
)) {
    if (Test-Path (Join-Path $RepoRoot $OptionalRel)) {
        $RelativeTargets.Add($OptionalRel)
    }
}

$UniqueTargets = $RelativeTargets | Sort-Object -Unique
if (-not $UniqueTargets -or $UniqueTargets.Count -eq 0) {
    Write-Host "Khong tim thay file nao de sao luu."
    exit 0
}

Write-Host "Repo root  : $RepoRoot"
Write-Host "Backup dir : $ResolvedBackup"
Write-Host "Mode       : $(if ($DryRun) { 'DRY-RUN (khong ghi file)' } else { 'COPY' })"
Write-Host "So file    : $($UniqueTargets.Count)"

foreach ($Rel in $UniqueTargets) {
    $Src = Join-Path $RepoRoot $Rel
    $Dst = Join-Path $ResolvedBackup $Rel
    if ($DryRun) {
        Write-Host "  [dry-run] $Rel"
    } else {
        $DstParent = Split-Path -Parent $Dst
        if (-not (Test-Path $DstParent)) {
            New-Item -ItemType Directory -Path $DstParent -Force | Out-Null
        }
        Copy-Item -Path $Src -Destination $Dst -Force
        Write-Host "  [copied]  $Rel"
    }
}

if ($DryRun) {
    Write-Host "DRY-RUN hoan tat. Khong co file nao duoc sao chep."
} else {
    Write-Host "Sao luu hoan tat tai: $ResolvedBackup"
    Write-Host "LUU Y: Khong sao chep thu muc backup nay vao ben trong repo Git."
}
exit 0
