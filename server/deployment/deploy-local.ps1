# Check Docker Desktop status
Write-Host "Checking Docker Desktop status..." -ForegroundColor Cyan
$dockerRunning = $false
try {
    docker ps > $null 2>&1
    if ($LASTEXITCODE -eq 0) {
        $dockerRunning = $true
        Write-Host "[OK] Docker Desktop is running" -ForegroundColor Green
    }
}
catch {
    $dockerRunning = $false
}

if (-not $dockerRunning) {
    Write-Host "`n[WARNING] Docker Desktop is not running!" -ForegroundColor Yellow
    Write-Host "Attempting to start Docker Desktop..." -ForegroundColor Cyan
    
    # Try to start Docker Desktop
    $dockerPath = "C:\Program Files\Docker\Docker\Docker Desktop.exe"
    if (Test-Path $dockerPath) {
        Start-Process $dockerPath
        Write-Host "Docker Desktop is starting, please wait..." -ForegroundColor Yellow
        Write-Host "Waiting for Docker to be ready (max 60 seconds)..." -ForegroundColor Yellow
        
        # Wait for Docker to start (max 60 seconds)
        $timeout = 60
        $elapsed = 0
        while ($elapsed -lt $timeout) {
            Start-Sleep -Seconds 2
            $elapsed += 2
            try {
                docker ps > $null 2>&1
                if ($LASTEXITCODE -eq 0) {
                    Write-Host "[OK] Docker Desktop is now running!" -ForegroundColor Green
                    $dockerRunning = $true
                    break
                }
            }
            catch {
                # Continue waiting
            }
            Write-Host "." -NoNewline
        }
        Write-Host ""
    }
    else {
        Write-Host "`n[ERROR] Docker Desktop not found at: $dockerPath" -ForegroundColor Red
        Write-Host "Please install Docker Desktop or start it manually." -ForegroundColor Yellow
        exit 1
    }
    
    if (-not $dockerRunning) {
        Write-Host "`n[ERROR] Docker Desktop failed to start within 60 seconds" -ForegroundColor Red
        Write-Host "Please start Docker Desktop manually and try again." -ForegroundColor Yellow
        exit 1
    }
}

# Continue deployment
$timestamp = Get-Date -Format "yyyyMMdd-HHmmss"
$imageName = "asia-east1-docker.pkg.dev/klab-475703/trading/analysis:$timestamp"

Write-Host "`nBuilding and deploying with tag: $timestamp" -ForegroundColor Cyan

# Build
Write-Host "`nStep 1/4: Building Docker image..." -ForegroundColor Green
docker build -t $imageName -f deployment/Dockerfile .
if ($LASTEXITCODE -ne 0) { 
    Write-Host "[ERROR] Docker build failed!" -ForegroundColor Red
    exit 1 
}

# Push
Write-Host "`nStep 2/4: Pushing to Artifact Registry..." -ForegroundColor Green
docker push $imageName
if ($LASTEXITCODE -ne 0) { 
    Write-Host "[ERROR] Docker push failed!" -ForegroundColor Red
    exit 1 
}

# Deploy
Write-Host "`nStep 3/4: Deploying to Cloud Run..." -ForegroundColor Green
gcloud run deploy trading-analysis `
    --image $imageName `
    --region asia-east1 `
    --platform managed `
    --port 8080 `
    --memory 512Mi `
    --cpu 1 `
    --timeout 300
if ($LASTEXITCODE -ne 0) { 
    Write-Host "[ERROR] Deployment failed!" -ForegroundColor Red
    exit 1 
}

# Clean up
Write-Host "`nStep 4/4: Cleaning up local image..." -ForegroundColor Green
docker rmi $imageName
Write-Host "[OK] Local image removed: $imageName" -ForegroundColor Green

Write-Host "`n========================================" -ForegroundColor Cyan
Write-Host "[SUCCESS] Deployment completed!" -ForegroundColor Green
Write-Host "Image tag: $timestamp" -ForegroundColor Yellow
Write-Host "========================================" -ForegroundColor Cyan
