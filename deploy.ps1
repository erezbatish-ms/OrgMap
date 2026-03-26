#!/usr/bin/env pwsh
<#
.SYNOPSIS
    Deploy OrgMap to Azure.
.DESCRIPTION
    This script deploys the complete OrgMap application to Azure:
    1. Creates the resource group
    2. Deploys infrastructure via Bicep (PostgreSQL, Redis, OpenAI, Key Vault, ACR, Container Apps Environment)
    3. Builds and pushes Docker images to ACR
    4. Creates Container App instances for frontend and backend
    5. Runs database migrations
.PARAMETER Environment
    The environment name (dev or prod). Default: dev
.PARAMETER Location
    The Azure region. Default: eastus2
.PARAMETER PostgresPassword
    The PostgreSQL admin password. If not provided, a random one is generated.
.EXAMPLE
    .\deploy.ps1 -Environment dev -Location eastus2
#>

param(
    [string]$Environment = "dev",
    [string]$Location = "eastus2",
    [string]$PostgresPassword = ""
)

$ErrorActionPreference = "Stop"
Set-StrictMode -Version Latest

# --- Configuration ---
$prefix = "orgmap-$Environment"
$resourceGroup = "$prefix-rg"
$acrName = ($prefix -replace '-', '') + "acr"
$envName = "$prefix-env"
$backendAppName = "$prefix-backend"
$frontendAppName = "$prefix-frontend"

Write-Host "`n========================================" -ForegroundColor Cyan
Write-Host "  OrgMap Azure Deployment" -ForegroundColor Cyan
Write-Host "  Environment: $Environment" -ForegroundColor Cyan
Write-Host "  Region: $Location" -ForegroundColor Cyan
Write-Host "  Resource Group: $resourceGroup" -ForegroundColor Cyan
Write-Host "========================================`n" -ForegroundColor Cyan

# --- Generate password if not provided ---
if (-not $PostgresPassword) {
    $chars = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$%'
    $PostgresPassword = -join (1..24 | ForEach-Object { $chars[(Get-Random -Maximum $chars.Length)] })
    Write-Host "Generated PostgreSQL admin password (save this!): $PostgresPassword" -ForegroundColor Yellow
}

# --- Step 1: Create Resource Group ---
Write-Host "`n[1/6] Creating resource group '$resourceGroup'..." -ForegroundColor Green
az group create --name $resourceGroup --location $Location --tags project=OrgMap environment=$Environment --output none
if ($LASTEXITCODE -ne 0) { throw "Failed to create resource group" }
Write-Host "  Resource group created." -ForegroundColor Gray

# --- Step 2: Deploy Bicep Infrastructure ---
Write-Host "`n[2/6] Deploying Azure infrastructure (this takes 5-15 minutes)..." -ForegroundColor Green
$deployOutput = az deployment group create `
    --resource-group $resourceGroup `
    --template-file infra/main.bicep `
    --parameters environmentName=$Environment postgresAdminPassword=$PostgresPassword `
    --query "properties.outputs" `
    --output json 2>&1

if ($LASTEXITCODE -ne 0) {
    Write-Host "  Bicep deployment output:" -ForegroundColor Red
    Write-Host $deployOutput -ForegroundColor Red
    throw "Bicep deployment failed"
}

$outputs = $deployOutput | ConvertFrom-Json
$acrLoginServer = $outputs.containerRegistryLoginServer.value
$postgresqlFqdn = $outputs.postgresqlFqdn.value
$keyVaultName = $outputs.keyVaultName.value
$containerAppsEnvId = $outputs.containerAppsEnvironmentId.value

Write-Host "  Infrastructure deployed successfully!" -ForegroundColor Gray
Write-Host "  ACR: $acrLoginServer" -ForegroundColor Gray
Write-Host "  PostgreSQL: $postgresqlFqdn" -ForegroundColor Gray
Write-Host "  Key Vault: $keyVaultName" -ForegroundColor Gray

# --- Step 3: Login to ACR and build/push images ---
Write-Host "`n[3/6] Building and pushing Docker images..." -ForegroundColor Green
az acr login --name $acrName
if ($LASTEXITCODE -ne 0) { throw "Failed to login to ACR" }

# Build backend
Write-Host "  Building backend image..." -ForegroundColor Gray
docker build -t "${acrLoginServer}/orgmap-backend:latest" ./backend
if ($LASTEXITCODE -ne 0) { throw "Failed to build backend image" }
docker push "${acrLoginServer}/orgmap-backend:latest"
if ($LASTEXITCODE -ne 0) { throw "Failed to push backend image" }
Write-Host "  Backend image pushed." -ForegroundColor Gray

# Build frontend
Write-Host "  Building frontend image..." -ForegroundColor Gray
docker build -t "${acrLoginServer}/orgmap-frontend:latest" ./frontend
if ($LASTEXITCODE -ne 0) { throw "Failed to build frontend image" }
docker push "${acrLoginServer}/orgmap-frontend:latest"
if ($LASTEXITCODE -ne 0) { throw "Failed to push frontend image" }
Write-Host "  Frontend image pushed." -ForegroundColor Gray

# --- Step 4: Get secrets from Key Vault ---
Write-Host "`n[4/6] Retrieving secrets and configuring apps..." -ForegroundColor Green

# Assign ourselves Key Vault Secrets User role
$currentUser = az ad signed-in-user show --query id -o tsv
az role assignment create `
    --role "Key Vault Secrets User" `
    --assignee $currentUser `
    --scope (az keyvault show --name $keyVaultName --query id -o tsv) `
    --output none 2>$null

Start-Sleep -Seconds 10  # Wait for RBAC propagation

$dbUrl = az keyvault secret show --vault-name $keyVaultName --name "database-url" --query value -o tsv
$redisUrl = az keyvault secret show --vault-name $keyVaultName --name "redis-url" --query value -o tsv
$openaiKey = az keyvault secret show --vault-name $keyVaultName --name "azure-openai-api-key" --query value -o tsv
$openaiEndpoint = az keyvault secret show --vault-name $keyVaultName --name "azure-openai-endpoint" --query value -o tsv

# Get ACR credentials
$acrPassword = az acr credential show --name $acrName --query "passwords[0].value" -o tsv
$acrUsername = az acr credential show --name $acrName --query username -o tsv

# --- Step 5: Create Container Apps ---
Write-Host "`n[5/6] Creating Container Apps..." -ForegroundColor Green

# Create backend Container App
Write-Host "  Creating backend app..." -ForegroundColor Gray
az containerapp create `
    --name $backendAppName `
    --resource-group $resourceGroup `
    --environment $envName `
    --image "${acrLoginServer}/orgmap-backend:latest" `
    --registry-server $acrLoginServer `
    --registry-username $acrUsername `
    --registry-password $acrPassword `
    --target-port 8000 `
    --ingress external `
    --min-replicas 1 `
    --max-replicas 3 `
    --cpu 0.5 `
    --memory 1Gi `
    --env-vars `
        "DATABASE_URL=$dbUrl" `
        "REDIS_URL=$redisUrl" `
        "AZURE_OPENAI_API_KEY=$openaiKey" `
        "AZURE_OPENAI_ENDPOINT=$openaiEndpoint" `
        "AZURE_OPENAI_DEPLOYMENT=gpt-4o" `
        "AZURE_OPENAI_API_VERSION=2024-10-21" `
        "CORS_ORIGINS=*" `
    --output none

if ($LASTEXITCODE -ne 0) { throw "Failed to create backend Container App" }

$backendUrl = az containerapp show --name $backendAppName --resource-group $resourceGroup --query "properties.configuration.ingress.fqdn" -o tsv
$backendUrl = "https://$backendUrl"
Write-Host "  Backend deployed: $backendUrl" -ForegroundColor Gray

# Create frontend Container App
Write-Host "  Creating frontend app..." -ForegroundColor Gray
az containerapp create `
    --name $frontendAppName `
    --resource-group $resourceGroup `
    --environment $envName `
    --image "${acrLoginServer}/orgmap-frontend:latest" `
    --registry-server $acrLoginServer `
    --registry-username $acrUsername `
    --registry-password $acrPassword `
    --target-port 3000 `
    --ingress external `
    --min-replicas 1 `
    --max-replicas 3 `
    --cpu 0.5 `
    --memory 1Gi `
    --env-vars `
        "NEXT_PUBLIC_API_URL=$backendUrl" `
    --output none

if ($LASTEXITCODE -ne 0) { throw "Failed to create frontend Container App" }

$frontendUrl = az containerapp show --name $frontendAppName --resource-group $resourceGroup --query "properties.configuration.ingress.fqdn" -o tsv
$frontendUrl = "https://$frontendUrl"
Write-Host "  Frontend deployed: $frontendUrl" -ForegroundColor Gray

# Update backend CORS with actual frontend URL
Write-Host "  Updating backend CORS..." -ForegroundColor Gray
az containerapp update `
    --name $backendAppName `
    --resource-group $resourceGroup `
    --set-env-vars "CORS_ORIGINS=$frontendUrl" `
    --output none

# --- Step 6: Run Database Migrations ---
Write-Host "`n[6/6] Running database migrations..." -ForegroundColor Green

# Add firewall rule for current IP
$myIp = (Invoke-RestMethod -Uri "https://api.ipify.org")
$pgServerName = "$prefix-postgres"
az postgres flexible-server firewall-rule create `
    --resource-group $resourceGroup `
    --name $pgServerName `
    --rule-name AllowDeployment `
    --start-ip-address $myIp `
    --end-ip-address $myIp `
    --output none 2>$null

# Run Alembic migrations via a temporary container exec
Write-Host "  Running Alembic migrations..." -ForegroundColor Gray
az containerapp exec `
    --name $backendAppName `
    --resource-group $resourceGroup `
    --command "alembic upgrade head" 2>$null

if ($LASTEXITCODE -ne 0) {
    Write-Host "  Container exec not available yet. Running migrations locally..." -ForegroundColor Yellow
    Push-Location backend
    $env:DATABASE_URL = $dbUrl -replace 'asyncpg', 'psycopg2'
    pip install psycopg2-binary --quiet 2>$null
    python -m alembic upgrade head
    Pop-Location
}

# --- Done! ---
Write-Host "`n========================================" -ForegroundColor Cyan
Write-Host "  Deployment Complete!" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""
Write-Host "  Frontend: $frontendUrl" -ForegroundColor Green
Write-Host "  Backend API: $backendUrl" -ForegroundColor Green
Write-Host "  API Docs: $backendUrl/docs" -ForegroundColor Green
Write-Host "  Health: $backendUrl/health" -ForegroundColor Green
Write-Host ""
Write-Host "  PostgreSQL: $postgresqlFqdn" -ForegroundColor Gray
Write-Host "  Key Vault: $keyVaultName" -ForegroundColor Gray
Write-Host "  Resource Group: $resourceGroup" -ForegroundColor Gray
Write-Host ""
Write-Host "  PostgreSQL Password: $PostgresPassword" -ForegroundColor Yellow
Write-Host "  (Save this password securely!)" -ForegroundColor Yellow
Write-Host ""
