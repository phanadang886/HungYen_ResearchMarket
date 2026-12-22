<#
.SYNOPSIS
    Smoke test va do kich thuoc/thoi gian tai (raw vs gzip) cho backend FastAPI.
.EXAMPLE
    powershell -ExecutionPolicy Bypass -File scripts/smoke_test_backend.ps1
    powershell -ExecutionPolicy Bypass -File scripts/smoke_test_backend.ps1 -BaseUrl "http://127.0.0.1:8028"
#>

[CmdletBinding()]
param(
    [string]$BaseUrl = "http://127.0.0.1:8000",
    [string]$Origin = "http://localhost:5173"
)

$ErrorActionPreference = "Stop"
$ProgressPreference = "SilentlyContinue"
$Base = $BaseUrl.TrimEnd('/')
$Failed = $false

function Measure-WireGet {
    param(
        [string]$Url,
        [string]$AcceptEncoding,
        [string]$RequestOrigin
    )
    $req = [System.Net.HttpWebRequest]::Create($Url)
    $req.Method = "GET"
    $req.Timeout = 30000
    $req.AutomaticDecompression = [System.Net.DecompressionMethods]::None
    $req.Headers.Add("Accept-Encoding", $AcceptEncoding)
    $req.Headers.Add("Origin", $RequestOrigin)

    $sw = [System.Diagnostics.Stopwatch]::StartNew()
    $resp = $req.GetResponse()
    try {
        $stream = $resp.GetResponseStream()
        $ms = New-Object System.IO.MemoryStream
        $buf = New-Object byte[] 65536
        while (($read = $stream.Read($buf, 0, $buf.Length)) -gt 0) {
            $ms.Write($buf, 0, $read)
        }
        $sw.Stop()
        return [PSCustomObject]@{
            Status          = [int]$resp.StatusCode
            WireBytes       = $ms.Length
            ContentLength   = $resp.Headers["Content-Length"]
            ContentEncoding = $resp.Headers["Content-Encoding"]
            ContentType     = $resp.Headers["Content-Type"]
            CacheControl    = $resp.Headers["Cache-Control"]
            ACAO            = $resp.Headers["Access-Control-Allow-Origin"]
            ElapsedMs       = [Math]::Round($sw.Elapsed.TotalMilliseconds, 1)
        }
    } finally {
        $resp.Close()
    }
}

Write-Host "=== Smoke test backend: $Base (Origin: $Origin) ==="

try {
    $health = Invoke-WebRequest -UseBasicParsing -Uri "$Base/api/health" -TimeoutSec 5
    Write-Host "[OK] GET /api/health -> $($health.StatusCode) $($health.Content)"
} catch {
    Write-Host "[FAIL] GET /api/health -> $($_.Exception.Message)"
    exit 1
}

try {
    $preflight = Invoke-WebRequest -UseBasicParsing -Method Options -Uri "$Base/api/layers" -Headers @{
        Origin = $Origin
        "Access-Control-Request-Method" = "GET"
    } -TimeoutSec 5
    $acao = $preflight.Headers["Access-Control-Allow-Origin"]
    if ($acao -ne $Origin) {
        Write-Host "[FAIL] OPTIONS /api/layers CORS ACAO='$acao' (expected '$Origin')"
        $Failed = $true
    } else {
        Write-Host "[OK] OPTIONS /api/layers -> $($preflight.StatusCode) ACAO=$acao"
    }
} catch {
    Write-Host "[FAIL] OPTIONS /api/layers -> $($_.Exception.Message)"
    $Failed = $true
}

try {
    $layersRes = Invoke-WebRequest -UseBasicParsing -Uri "$Base/api/layers" -Headers @{ Origin = $Origin } -TimeoutSec 5
    $layersObj = $layersRes.Content | ConvertFrom-Json
    Write-Host "[OK] GET /api/layers -> $($layersRes.StatusCode) complete=$($layersObj.complete) layers=$($layersObj.layers.Count) ACAO=$($layersRes.Headers['Access-Control-Allow-Origin'])"
} catch {
    Write-Host "[FAIL] GET /api/layers -> $($_.Exception.Message)"
    $Failed = $true
}

$Files = @("province.geojson", "wards.geojson", "roads.geojson", "pois.geojson", "companies.geojson")
$Rows = @()

foreach ($File in $Files) {
    $Url = "$Base/data/$File"
    try {
        $raw = Measure-WireGet -Url $Url -AcceptEncoding "identity" -RequestOrigin $Origin
        $gz  = Measure-WireGet -Url $Url -AcceptEncoding "gzip" -RequestOrigin $Origin
        $ratio = if ($raw.WireBytes -gt 0) {
            [Math]::Round((1.0 - ($gz.WireBytes / [double]$raw.WireBytes)) * 100.0, 1)
        } else { 0.0 }
        $Rows += [PSCustomObject]@{
            File       = $File
            Status     = $gz.Status
            RawBytes   = $raw.WireBytes
            RawCL      = $raw.ContentLength
            RawMs      = $raw.ElapsedMs
            GzipBytes  = $gz.WireBytes
            GzipEnc    = $gz.ContentEncoding
            SavedPct   = "$ratio%"
            GzipMs     = $gz.ElapsedMs
            CacheCtrl  = $gz.CacheControl
            Type       = $gz.ContentType
            ACAO       = $gz.ACAO
        }
        if ($gz.ACAO -ne $Origin) {
            Write-Host "[FAIL] CORS missing on gzipped /data/$File (ACAO='$($gz.ACAO)')"
            $Failed = $true
        }
    } catch {
        Write-Host "[FAIL] GET /data/$File -> $($_.Exception.Message)"
        $Failed = $true
    }
}

Write-Host ""
Write-Host "=== Benchmark /data/*.geojson (identity vs gzip) ==="
$Rows | Format-Table -AutoSize

if ($Failed) {
    Write-Host "Ket qua: CO LOI."
    exit 1
}
Write-Host "Ket qua: TAT CA SMOKE TEST DAT."
exit 0
