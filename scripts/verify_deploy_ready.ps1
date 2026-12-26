<#
.SYNOPSIS
    Kiem tra tinh san sang deploy Render (backend) + Vercel (frontend) cho du an Hung Yen Market Research.
.EXAMPLE
    powershell -ExecutionPolicy Bypass -File scripts/verify_deploy_ready.ps1 -Port 8058
    powershell -ExecutionPolicy Bypass -File scripts/verify_deploy_ready.ps1 -Port 8058 -SkipFrontendBuild
#>

[CmdletBinding()]
param(
    [int]$Port = 8058,
    [string]$SimulateFrontendOrigin = "https://hungyen-market-research.vercel.app",
    [switch]$SkipFrontendBuild,
    [switch]$SkipSecurityCheck
)

$ErrorActionPreference = "Stop"
$ProgressPreference = "SilentlyContinue"

$RepoRoot = [System.IO.Path]::GetFullPath((Join-Path $PSScriptRoot "..")).TrimEnd('\', '/')
$Failed = $false

Write-Host "=== Kiem tra san sang deploy (Repo: $RepoRoot) ==="

# 1. render.yaml
$RenderPath = Join-Path $RepoRoot "render.yaml"
if (-not (Test-Path $RenderPath)) {
    Write-Host "[FAIL] 1/5 Thieu render.yaml"
    $Failed = $true
} else {
    $RenderText = Get-Content -Path $RenderPath -Raw -Encoding UTF8
    $RequiredRender = @("rootDir: backend", "healthCheckPath: /api/health", "sync: false", "DATA_DIR", "CORS_ORIGINS")
    $MissingRender = $RequiredRender | Where-Object { $RenderText -notlike "*$_*" }
    if ($MissingRender) {
        Write-Host "[FAIL] 1/5 render.yaml thieu: $($MissingRender -join ', ')"
        $Failed = $true
    } else {
        Write-Host "[OK] 1/5 render.yaml du cau hinh bat buoc (rootDir, healthCheckPath, sync: false, DATA_DIR, CORS_ORIGINS)."
    }
}

# 2. frontend/vercel.json
$VercelPath = Join-Path $RepoRoot "frontend\vercel.json"
if (-not (Test-Path $VercelPath)) {
    Write-Host "[FAIL] 2/5 Thieu frontend/vercel.json"
    $Failed = $true
} else {
    try {
        $VercelObj = Get-Content -Path $VercelPath -Raw -Encoding UTF8 | ConvertFrom-Json
        if ($VercelObj.buildCommand -and $VercelObj.outputDirectory -eq "dist" -and $VercelObj.rewrites.Count -ge 1) {
            Write-Host "[OK] 2/5 frontend/vercel.json hop le (buildCommand='$($VercelObj.buildCommand)', outputDirectory='dist', rewrites=$($VercelObj.rewrites.Count))."
        } else {
            Write-Host "[FAIL] 2/5 frontend/vercel.json thieu buildCommand/outputDirectory/rewrites."
            $Failed = $true
        }
    } catch {
        Write-Host "[FAIL] 2/5 frontend/vercel.json khong phai JSON hop le: $($_.Exception.Message)"
        $Failed = $true
    }
}

# 3. Security check (fail-closed mac dinh)
if ($SkipSecurityCheck) {
    Write-Host "[SKIP] 3/5 Bo qua python scripts/check_security.py (--SkipSecurityCheck)."
} else {
    $SecScript = Join-Path $RepoRoot "scripts\check_security.py"
    & python $SecScript
    if ($LASTEXITCODE -ne 0) {
        Write-Host "[FAIL] 3/5 scripts/check_security.py that bai (exit $LASTEXITCODE)."
        $Failed = $true
    } else {
        Write-Host "[OK] 3/5 scripts/check_security.py dat (0 loi)."
    }
}

# 4. Live backend simulation with production-like CORS_ORIGINS
$VenvPython = Join-Path $RepoRoot "backend\.venv\Scripts\python.exe"
$PythonExe = if (Test-Path $VenvPython) { $VenvPython } else { "python" }
$OldDataDir = $env:DATA_DIR
$OldCors = $env:CORS_ORIGINS
$proc = $null
try {
    $env:DATA_DIR = "data/processed"
    $env:CORS_ORIGINS = "$SimulateFrontendOrigin,http://localhost:5173"
    $AppDir = Join-Path $RepoRoot "backend"
    $proc = Start-Process -FilePath $PythonExe -ArgumentList "-m","uvicorn","app.main:app","--app-dir","`"$AppDir`"","--host","127.0.0.1","--port","$Port" -PassThru -WindowStyle Hidden
    $ready = $false
    for ($i = 0; $i -lt 30; $i++) {
        try {
            $h = Invoke-WebRequest -UseBasicParsing -Uri "http://127.0.0.1:$Port/api/health" -TimeoutSec 2
            if ($h.StatusCode -eq 200) { $ready = $true; break }
        } catch { Start-Sleep -Milliseconds 300 }
    }
    if (-not $ready) {
        throw "Khong khoi dong duoc uvicorn tai cong $Port"
    }

    $opt = Invoke-WebRequest -UseBasicParsing -Method Options -Uri "http://127.0.0.1:$Port/api/layers" -Headers @{
        Origin = $SimulateFrontendOrigin
        "Access-Control-Request-Method" = "GET"
    } -TimeoutSec 5
    $lay = Invoke-WebRequest -UseBasicParsing -Uri "http://127.0.0.1:$Port/api/layers" -Headers @{ Origin = $SimulateFrontendOrigin } -TimeoutSec 5
    $layObj = $lay.Content | ConvertFrom-Json

    $req = [System.Net.HttpWebRequest]::Create("http://127.0.0.1:$Port/data/province.geojson")
    $req.Method = "GET"
    $req.Timeout = 10000
    $req.AutomaticDecompression = [System.Net.DecompressionMethods]::None
    $req.Headers.Add("Accept-Encoding", "gzip")
    $req.Headers.Add("Origin", $SimulateFrontendOrigin)
    $resp = $req.GetResponse()
    $gzEnc = $resp.Headers["Content-Encoding"]
    $gzCC = $resp.Headers["Cache-Control"]
    $gzACAO = $resp.Headers["Access-Control-Allow-Origin"]
    $gzStatus = [int]$resp.StatusCode
    $resp.Close()

    if ($opt.Headers["Access-Control-Allow-Origin"] -eq $SimulateFrontendOrigin -and
        $lay.Headers["Access-Control-Allow-Origin"] -eq $SimulateFrontendOrigin -and
        $gzStatus -eq 200 -and $gzEnc -eq "gzip" -and $gzCC -like "*max-age=*" -and
        $gzACAO -eq $SimulateFrontendOrigin) {
        Write-Host "[OK] 4/5 Backend production-style PASS (Origin=$SimulateFrontendOrigin, layers=$($layObj.layers.Count), gzip=$gzEnc, Cache-Control='$gzCC')."
    } else {
        Write-Host "[FAIL] 4/5 Backend CORS/GZip/Cache khong dat (OPTIONS ACAO='$($opt.Headers['Access-Control-Allow-Origin'])', GET ACAO='$($lay.Headers['Access-Control-Allow-Origin'])', province status=$gzStatus enc='$gzEnc' cc='$gzCC' acao='$gzACAO')."
        $Failed = $true
    }
} catch {
    Write-Host "[FAIL] 4/5 Loi kiem thu backend: $($_.Exception.Message)"
    $Failed = $true
} finally {
    if ($proc -and -not $proc.HasExited) { Stop-Process -Id $proc.Id -Force }
    $env:DATA_DIR = $OldDataDir
    $env:CORS_ORIGINS = $OldCors
}

# 5. Frontend production build
if ($SkipFrontendBuild) {
    Write-Host "[SKIP] 5/5 Bo qua frontend npm run build (--SkipFrontendBuild)."
} else {
    Push-Location (Join-Path $RepoRoot "frontend")
    try {
        npm run build | Out-Host
        $distIndex = Join-Path $RepoRoot "frontend\dist\index.html"
        if ($LASTEXITCODE -eq 0 -and (Test-Path $distIndex)) {
            Write-Host "[OK] 5/5 Frontend build thanh cong (dist/index.html ton tai)."
        } else {
            Write-Host "[FAIL] 5/5 Frontend build that bai (exit $LASTEXITCODE)."
            $Failed = $true
        }
    } finally {
        Pop-Location
    }
}

if ($Failed) {
    Write-Host "=== Ket qua: CHUA SAN SANG DEPLOY ==="
    exit 1
}
Write-Host "=== Ket qua: SAN SANG DEPLOY ==="
exit 0
