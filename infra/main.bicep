targetScope = 'resourceGroup'

@description('The environment name (dev, prod)')
param environmentName string = 'dev'

@description('The Azure region for resources')
param location string = resourceGroup().location

@description('The PostgreSQL admin password')
@secure()
param postgresAdminPassword string

@description('The Azure OpenAI API key')
@secure()
param azureOpenAiApiKey string

var prefix = 'orgmap-${environmentName}'
var tags = {
  project: 'OrgMap'
  environment: environmentName
}

// Log Analytics Workspace
module logAnalytics 'modules/log-analytics.bicep' = {
  name: 'log-analytics'
  params: {
    name: '${prefix}-logs'
    location: location
    tags: tags
  }
}

// Container Registry
module containerRegistry 'modules/container-registry.bicep' = {
  name: 'container-registry'
  params: {
    name: replace('${prefix}acr', '-', '')
    location: location
    tags: tags
  }
}

// PostgreSQL Flexible Server
module postgresql 'modules/postgresql.bicep' = {
  name: 'postgresql'
  params: {
    name: '${prefix}-postgres'
    location: location
    tags: tags
    adminPassword: postgresAdminPassword
  }
}

// Redis Cache
module redis 'modules/redis.bicep' = {
  name: 'redis'
  params: {
    name: '${prefix}-redis'
    location: location
    tags: tags
  }
}

// Azure OpenAI
module openai 'modules/openai.bicep' = {
  name: 'openai'
  params: {
    name: '${prefix}-openai'
    location: location
    tags: tags
  }
}

// Key Vault
module keyVault 'modules/keyvault.bicep' = {
  name: 'keyvault'
  params: {
    name: '${prefix}-kv'
    location: location
    tags: tags
    secrets: {
      'database-url': 'postgresql+asyncpg://orgmapadmin:${postgresAdminPassword}@${postgresql.outputs.fqdn}:5432/orgmap'
      'redis-url': 'rediss://:${redis.outputs.primaryKey}@${redis.outputs.hostName}:6380/0'
      'azure-openai-api-key': azureOpenAiApiKey
      'azure-openai-endpoint': openai.outputs.endpoint
    }
  }
}

// Container Apps Environment
module containerApps 'modules/container-apps.bicep' = {
  name: 'container-apps'
  params: {
    environmentName: '${prefix}-env'
    location: location
    tags: tags
    logAnalyticsWorkspaceId: logAnalytics.outputs.workspaceId
    containerRegistryName: containerRegistry.outputs.name
    containerRegistryLoginServer: containerRegistry.outputs.loginServer
    keyVaultName: keyVault.outputs.name
  }
}

output containerRegistryLoginServer string = containerRegistry.outputs.loginServer
output containerAppsEnvironmentId string = containerApps.outputs.environmentId
output postgresqlFqdn string = postgresql.outputs.fqdn
output keyVaultName string = keyVault.outputs.name
