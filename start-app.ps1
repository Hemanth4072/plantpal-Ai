<#
  Plant Pal AI - ONE-CLICK local launcher
  ======================================
  Double-click:  start-app.bat
  Or PowerShell:
      cd "<path>\plant-pal-ai"
      powershell -ExecutionPolicy Bypass -File .\start-app.ps1

  Steps:
    1. Free ports 8000 & 3000 (kill any process blocking them)
    2. Python 3.12 + Node.js check
    3. backend\.venv + pip install requirements.txt
    4. .env files, ML model (train demo if missing)
    5. npm install (frontend)
    6. Start backend + frontend in new windows, open browser
#>

$ErrorActionPreference = 'Stop'

$BackendPort  = 8000
$FrontendPort = 3000
$AppPorts     = @($BackendPort, $FrontendPort)

# ---------------------------------------------------------------- paths
$Root        = Split-Path -Parent $MyInvocation.MyCommand.Path
$BackendDir  = Join-Path $Root 'backend'
$FrontendDir = Join-Path $Root 'frontend'

if (-not (Test-Path $BackendDir) -or -not (Test-Path $FrontendDir)) {
    Write-Host "ERROR: start-app.ps1 must live in plant-pal-ai/ (backend/ and frontend/ not found)." -ForegroundColor Red
    Read-Host "Press Enter to exit"
    exit 1
}

function Write-Step($msg)  { Write-Host "`n==> $msg" -ForegroundColor Cyan }
function Write-Ok($msg)    { Write-Host "    OK: $msg" -ForegroundColor Green }
function Write-Warn2($msg) { Write-Host "    WARN: $msg" -ForegroundColor Yellow }

function Invoke-Native([string]$commandLine, [switch]$Quiet) {
    if ($Quiet) { $commandLine += ' >nul 2>&1' } else { $commandLine += ' 2>&1' }
    cmd /c $commandLine | Out-Host
    return $LASTEXITCODE
}

function Test-FrontendReady {
    $bin = Join-Path $FrontendDir 'node_modules\.bin\react-scripts.cmd'
    $pkg = Join-Path $FrontendDir 'node_modules\react-scripts\package.json'
    $binAlt = Join-Path $FrontendDir 'node_modules\.bin\react-scripts'
    return ((Test-Path $bin) -or (Test-Path $binAlt)) -and (Test-Path $pkg)
}

function Install-FrontendDeps {
    param([switch]$ForceClean)

    Set-Location $FrontendDir
    $nm = Join-Path $FrontendDir 'node_modules'

    if ($ForceClean -and (Test-Path $nm)) {
        Write-Host "    Removing broken node_modules (this may take a minute)..."
        Remove-Item -Recurse -Force $nm -ErrorAction SilentlyContinue
        Start-Sleep -Seconds 1
    }

    Write-Host "    Running npm install (react-scripts + dependencies)..."
    $code = Invoke-Native "npm install --no-audit --no-fund --legacy-peer-deps"
    if ($code -ne 0) {
        Write-Host "    Retrying npm install with cache clean..."
        Invoke-Native "npm cache clean --force" -Quiet | Out-Null
        $code = Invoke-Native "npm install --no-audit --no-fund --legacy-peer-deps"
    }
    if ($code -ne 0) {
        return $false
    }
    return (Test-FrontendReady)
}

# ---------------------------------------------------------------- port cleanup
function Get-PidsOnPort([int]$Port) {
    $pids = [System.Collections.Generic.HashSet[int]]::new()
    try {
        $conns = Get-NetTCPConnection -LocalPort $Port -ErrorAction SilentlyContinue |
            Where-Object { $_.State -in @('Listen', 'Established', 'Bound') }
        foreach ($c in $conns) {
            if ($c.OwningProcess -gt 0) { [void]$pids.Add([int]$c.OwningProcess) }
        }
    } catch { }

    if ($pids.Count -eq 0) {
        $lines = netstat -ano -p tcp 2>$null | Select-String ":$Port\s"
        foreach ($line in $lines) {
            if ($line -match '\s(\d+)\s*$') {
                $pidVal = [int]$Matches[1]
                if ($pidVal -gt 0) { [void]$pids.Add($pidVal) }
            }
        }
    }
    return @($pids)
}

function Stop-PidSafe([int]$ProcessId) {
    if ($ProcessId -le 4) { return $false }
    try {
        $proc = Get-Process -Id $ProcessId -ErrorAction Stop
        Write-Host "       Stopping PID $ProcessId ($($proc.ProcessName))..." -ForegroundColor DarkYellow
        Stop-Process -Id $ProcessId -Force -ErrorAction Stop
        return $true
    } catch {
        try {
            taskkill /PID $ProcessId /F /T 2>$null | Out-Null
            return $true
        } catch {
            return $false
        }
    }
}

function Free-AppPorts {
    param([string]$Reason = 'startup')
    Write-Step "Freeing ports $BackendPort (API) and $FrontendPort (React) [$Reason]"
    $freed = 0
    foreach ($port in $AppPorts) {
        $attempt = 0
        while ($attempt -lt 5) {
            $attempt++
            $pids = Get-PidsOnPort -Port $port
            if ($pids.Count -eq 0) { break }
            foreach ($pidVal in $pids) {
                if (Stop-PidSafe -ProcessId $pidVal) { $freed++ }
            }
            Start-Sleep -Milliseconds 800
        }
        $still = Get-PidsOnPort -Port $port
        if ($still.Count -gt 0) {
            Write-Warn2 "Port $port may still be in use (PIDs: $($still -join ', ')). Try closing old terminal windows or run PowerShell as Administrator."
        } else {
            Write-Ok "Port $port is free"
        }
    }
    if ($freed -gt 0) {
        Write-Ok "Stopped $freed process(es) that were blocking app ports"
    }
}

# Free ports FIRST so a previous crashed run does not block startup
Free-AppPorts -Reason 'before setup'

# ---------------------------------------------------------------- python
Write-Step "Checking Python 3.12"
$PyCmd = $null
if ((Invoke-Native 'py -3.12 -c "import sys"' -Quiet) -eq 0) {
    $PyCmd = 'py -3.12'
} elseif ((Invoke-Native 'python -c "import sys; assert sys.version_info[:2] in [(3,10),(3,11),(3,12)]"' -Quiet) -eq 0) {
    $PyCmd = 'python'
}
if (-not $PyCmd) {
    Write-Host "ERROR: Install Python 3.12 from https://www.python.org/downloads/" -ForegroundColor Red
    Read-Host "Press Enter to exit"
    exit 1
}
Write-Ok "Using: $PyCmd"

# ---------------------------------------------------------------- node
Write-Step "Checking Node.js / npm"
try {
    Write-Ok "node $(node --version), npm $(npm --version)"
} catch {
    Write-Host "ERROR: Install Node.js 18+ from https://nodejs.org/" -ForegroundColor Red
    Read-Host "Press Enter to exit"
    exit 1
}

# ---------------------------------------------------------------- venv
Write-Step "Backend virtual environment (.venv)"
Set-Location $BackendDir
$VenvDir    = Join-Path $BackendDir '.venv'
$VenvPython = Join-Path $VenvDir 'Scripts\python.exe'

Write-Step "Backend virtual environment (.venv)"
Set-Location $BackendDir
$VenvDir    = Join-Path $BackendDir '.venv'
$VenvPython = Join-Path $VenvDir 'Scripts\python.exe'

$RecreateVenv = $false

if (Test-Path $VenvPython) {
    $Version = & $VenvPython -c "import sys; print(f'{sys.version_info.major}.{sys.version_info.minor}')"

    if ($Version -ne "3.12") {
        Write-Warn2 "Existing .venv uses Python $Version. Recreating with Python 3.12..."
        Remove-Item $VenvDir -Recurse -Force
        $RecreateVenv = $true
    } else {
        Write-Ok ".venv already uses Python 3.12"
    }
} else {
    $RecreateVenv = $true
}

if ($RecreateVenv) {
    Write-Host "    Creating .venv using Python 3.12..."
    $code = Invoke-Native "$PyCmd -m venv .venv"

    if ($code -ne 0 -or -not (Test-Path $VenvPython)) {
        Write-Host "ERROR: could not create .venv" -ForegroundColor Red
        Read-Host "Press Enter to exit"
        exit 1
    }

    Write-Ok ".venv created with Python 3.12"
}

# ---------------------------------------------------------------- pip deps
Write-Step "Installing backend dependencies into .venv"
$marker  = Join-Path $VenvDir '.deps-installed'
$reqFile = Join-Path $BackendDir 'requirements.txt'
$needInstall = $true
if ((Test-Path $marker) -and (Test-Path $reqFile) -and ((Get-Item $marker).LastWriteTime -ge (Get-Item $reqFile).LastWriteTime)) {
    if ((Invoke-Native "`"$VenvPython`" -c `"import fastapi, sqlalchemy, tensorflow, cv2`"" -Quiet) -eq 0) {
        $needInstall = $false
    }
}
if ($needInstall) {
    Write-Host "    pip install -r requirements.txt (first run: several minutes for TensorFlow)..."
    Invoke-Native "`"$VenvPython`" -m pip install --upgrade pip --trusted-host pypi.org --trusted-host files.pythonhosted.org" -Quiet | Out-Null
    $code = Invoke-Native "`"$VenvPython`" -m pip install -r requirements.txt --trusted-host pypi.org --trusted-host files.pythonhosted.org"
    if ($code -ne 0) {
        Write-Host "ERROR: pip install failed." -ForegroundColor Red
        Read-Host "Press Enter to exit"
        exit 1
    }
    New-Item -ItemType File -Path $marker -Force | Out-Null
    Write-Ok "Backend dependencies installed"
} else {
    Write-Ok "Backend dependencies already in .venv"
}

# ---------------------------------------------------------------- env
Write-Step "Environment files"
if (-not (Test-Path (Join-Path $BackendDir '.env'))) {
    Copy-Item (Join-Path $BackendDir '.env.example') (Join-Path $BackendDir '.env')
    Write-Ok "backend/.env created"
} else {
    Write-Ok "backend/.env present"
}

# ---------------------------------------------------------------- import check
Write-Step "Verifying FastAPI app"
$code = Invoke-Native "`"$VenvPython`" -c `"from app.main import app; print('import ok')`""
if ($code -ne 0) {
    Write-Host "ERROR: backend import failed (see output above)." -ForegroundColor Red
    Read-Host "Press Enter to exit"
    exit 1
}
Write-Ok "Backend imports OK"

# ---------------------------------------------------------------- ML model
Write-Step "ML disease model"
$ModelPath = Join-Path $BackendDir 'app\ml\artifacts\plant_disease_model.keras'
if (-not (Test-Path $ModelPath)) {
    Write-Host "    Training demo model (~1-2 min)..."
    $code = Invoke-Native "`"$VenvPython`" -m app.ml.train_model --demo --epochs 4 --fine-epochs 2 --no-aug"
    if ($code -ne 0 -or -not (Test-Path $ModelPath)) {
        Write-Host "ERROR: model training failed." -ForegroundColor Red
        Read-Host "Press Enter to exit"
        exit 1
    }
    Write-Ok "Demo model ready"
} else {
    Write-Ok "Model file present"
}

# ---------------------------------------------------------------- frontend
Write-Step "Frontend (npm)"
Set-Location $FrontendDir

if (-not (Test-FrontendReady)) {
    if (Test-Path (Join-Path $FrontendDir 'node_modules')) {
        Write-Warn2 "node_modules exists but react-scripts is missing or broken - reinstalling"
        if (-not (Install-FrontendDeps -ForceClean)) {
            Write-Host "ERROR: npm install failed. Try manually: cd frontend && npm install" -ForegroundColor Red
            Read-Host "Press Enter to exit"
            exit 1
        }
    } else {
        if (-not (Install-FrontendDeps)) {
            Write-Host "ERROR: npm install failed." -ForegroundColor Red
            Read-Host "Press Enter to exit"
            exit 1
        }
    }
    Write-Ok "Frontend dependencies installed (react-scripts ready)"
} else {
    Write-Ok "Frontend dependencies OK (react-scripts found)"
}

if (-not (Test-Path (Join-Path $FrontendDir '.env')) -and (Test-Path (Join-Path $FrontendDir '.env.example'))) {
    Copy-Item (Join-Path $FrontendDir '.env.example') (Join-Path $FrontendDir '.env')
    Write-Ok "frontend/.env created"
}

# ---------------------------------------------------------------- free ports again (before launch)
Free-AppPorts -Reason 'before launch'

# ---------------------------------------------------------------- start servers
Write-Step "Starting backend on port $BackendPort"
$backendCmd = @"
Set-Location '$BackendDir'
Write-Host 'Plant Pal AI - Backend (FastAPI)' -ForegroundColor Green
Write-Host 'http://127.0.0.1:$BackendPort  |  docs: /docs' -ForegroundColor Cyan
& '$VenvPython' -m uvicorn app.main:app --host 127.0.0.1 --port $BackendPort
"@
Start-Process powershell -ArgumentList '-NoExit', '-Command', $backendCmd | Out-Null

$backendUp = $false
for ($i = 0; $i -lt 45; $i++) {
    Start-Sleep -Seconds 1
    try {
        $r = Invoke-WebRequest -Uri "http://127.0.0.1:$BackendPort/health" -UseBasicParsing -TimeoutSec 2
        if ($r.StatusCode -eq 200) { $backendUp = $true; break }
    } catch { }
}
if ($backendUp) { Write-Ok "Backend: http://127.0.0.1:$BackendPort" }
else { Write-Warn2 "Backend slow to start - check the Backend PowerShell window" }

Write-Step "Starting frontend on port $FrontendPort"
$frontendCmd = @"
Set-Location '$FrontendDir'
`$env:BROWSER='none'
Write-Host 'Plant Pal AI - Frontend (React)' -ForegroundColor Green
Write-Host 'http://localhost:$FrontendPort' -ForegroundColor Cyan
if (-not (Test-Path 'node_modules\.bin\react-scripts.cmd') -and -not (Test-Path 'node_modules\.bin\react-scripts')) {
    Write-Host 'react-scripts missing - running npm install...' -ForegroundColor Yellow
    npm install --no-audit --no-fund --legacy-peer-deps
}
npm run start
"@
Start-Process powershell -ArgumentList '-NoExit', '-Command', $frontendCmd | Out-Null

$frontendUp = $false
for ($i = 0; $i -lt 120; $i++) {
    if ($i -gt 0 -and ($i % 5) -eq 0) {
        Write-Host "    Waiting for React dev server... ($($i * 2)s)" -ForegroundColor DarkGray
    }
    Start-Sleep -Seconds 2
    try {
        $r = Invoke-WebRequest -Uri "http://127.0.0.1:$FrontendPort" -UseBasicParsing -TimeoutSec 3
        if ($r.StatusCode -eq 200) { $frontendUp = $true; break }
    } catch { }
}
if ($frontendUp) { Write-Ok "Frontend: http://localhost:$FrontendPort" }
else {
    Write-Warn2 "Frontend did not respond in 4 min - check the Frontend window for npm/react errors"
    Write-Host "    Fix manually: cd frontend && rmdir /s /q node_modules && npm install && npm start" -ForegroundColor DarkYellow
}

# ---------------------------------------------------------------- ollama (optional)
Write-Step "Ollama (optional)"
try {
    Invoke-WebRequest -Uri 'http://127.0.0.1:11434/api/tags' -UseBasicParsing -TimeoutSec 2 | Out-Null
    Write-Ok "Ollama running - full LLM chat available"
} catch {
    Write-Warn2 "Ollama not running - chat uses offline answers (install: https://ollama.com)"
}

# ---------------------------------------------------------------- done
Write-Host ""
Write-Host "============================================================" -ForegroundColor Green
Write-Host "  Plant Pal AI is starting" -ForegroundColor Green
Write-Host "  Home / Login : http://localhost:$FrontendPort" -ForegroundColor White
Write-Host "  Register     : http://localhost:$FrontendPort/register" -ForegroundColor White
Write-Host "  API          : http://127.0.0.1:$BackendPort" -ForegroundColor White
Write-Host "  API docs     : http://127.0.0.1:$BackendPort/docs" -ForegroundColor White
Write-Host ""
Write-Host "  Close the two server windows to stop the app." -ForegroundColor DarkGray
Write-Host "============================================================" -ForegroundColor Green

if ($frontendUp) {
    Start-Process "http://localhost:$FrontendPort"
} elseif ($backendUp) {
    Start-Process "http://127.0.0.1:$BackendPort/docs"
}

Write-Host ""
Read-Host "Press Enter to close this launcher window (servers keep running)"
