param(
  [string]$Url = "https://arch-center.azureedge.net/icons/Azure_Public_Service_Icons_V21.zip",
  [switch]$KeepWork
)

$ErrorActionPreference = "Stop"

$RepoRoot = Resolve-Path (Join-Path $PSScriptRoot "..\..")
$IconRoot = Join-Path $RepoRoot "assets\azure-icons"
$ManifestPath = Join-Path $IconRoot "manifest.json"
$WorkRoot = Join-Path $RepoRoot ".cache\azure-icons-v21"
$ZipPath = Join-Path $WorkRoot "Azure_Public_Service_Icons_V21.zip"
$ExtractPath = Join-Path $WorkRoot "extracted"

if (!(Test-Path $ManifestPath)) {
  throw "Manifest not found: $ManifestPath"
}

function Normalize-Text([string]$Text) {
  if ([string]::IsNullOrWhiteSpace($Text)) { return "" }
  $t = $Text.ToLowerInvariant()
  $t = $t -replace "&", " and "
  $t = $t -replace "\+", " plus "
  $t = $t -replace "\.svg$", ""
  $t = $t -replace "[^a-z0-9]+", ""
  return $t
}

function Get-CoreTokens([string[]]$Values) {
  $stop = @{
    "azure" = $true; "microsoft" = $true; "service" = $true; "services" = $true;
    "for" = $true; "and" = $true; "the" = $true; "icon" = $true; "icons" = $true;
    "public" = $true; "preview" = $true; "resource" = $true; "resources" = $true
  }
  $tokens = New-Object System.Collections.Generic.List[string]
  foreach ($value in $Values) {
    if ([string]::IsNullOrWhiteSpace($value)) { continue }
    $parts = ($value.ToLowerInvariant() -replace "&", " and " -replace "[^a-z0-9]+", " ").Split(" ")
    foreach ($part in $parts) {
      if ($part.Length -lt 2) { continue }
      if ($stop.ContainsKey($part)) { continue }
      if (!$tokens.Contains($part)) { [void]$tokens.Add($part) }
    }
  }
  return $tokens.ToArray()
}

function Get-CandidateValues([string]$Id, [string]$Label) {
  $overrides = @{
    "aks" = @("kubernetes service", "kubernetes services")
    "aks-automatic" = @("aks automatic", "automatic kubernetes")
    "ai-studio" = @("ai studio", "azure ai studio")
    "azure-openai" = @("openai", "azure openai")
    "cognitive-services" = @("ai services", "cognitive services")
    "cognitive-search" = @("ai search", "cognitive search", "azure ai search")
    "form-recognizer" = @("document intelligence", "form recognizer", "form recognizers")
    "bot-services" = @("bot service", "bot services")
    "front-door" = @("front door", "front door cdn", "front door and cdn")
    "file-storage" = @("azure files", "storage files", "files")
    "queue-storage" = @("queue storage", "storage queues")
    "blob-storage" = @("blob storage", "storage blob")
    "data-lake-storage" = @("data lake storage", "storage data lake")
    "function-app" = @("function app", "function apps")
    "app-service" = @("app service", "app services")
    "app-service-plan" = @("app service plan", "app service plans")
    "container-registry" = @("container registry", "container registries")
    "container-instances" = @("container instances", "container instance")
    "container-apps" = @("container apps", "container app")
    "vm-scale-set" = @("virtual machine scale set", "scale sets")
    "virtual-machine" = @("virtual machine", "virtual machines")
    "entra-enterprise-apps" = @("enterprise applications", "entra enterprise apps")
    "entra-managed-identity" = @("managed identities", "managed identity")
    "entra-users" = @("users", "entra users")
    "defender-for-cloud" = @("defender for cloud")
    "application-insights" = @("application insights")
    "log-analytics" = @("log analytics")
    "azure-workbook" = @("workbooks", "workbook")
    "azure-arc" = @("azure arc")
    "auto-scale" = @("autoscale", "auto scale")
    "load-testing" = @("load testing")
    "network-security-group" = @("network security group", "network security groups")
    "private-endpoint" = @("private endpoint", "private endpoints")
    "private-link" = @("private link")
    "public-ip" = @("public ip", "public ip addresses")
    "dns-zone" = @("dns zones", "dns zone")
    "api-management" = @("api management")
    "api-connection" = @("api connections", "api connection")
    "app-configuration" = @("app configuration")
    "service-bus" = @("service bus")
    "event-grid" = @("event grid")
    "event-hub" = @("event hubs", "event hub")
    "power-bi" = @("power bi")
    "synapse-analytics" = @("synapse analytics")
    "stream-analytics" = @("stream analytics")
    "data-lake-analytics" = @("data lake analytics")
    "data-factory" = @("data factory")
  }

  $values = New-Object System.Collections.Generic.List[string]
  [void]$values.Add($Id)
  [void]$values.Add($Id -replace "-", " ")
  [void]$values.Add($Label)
  [void]$values.Add(($Label -replace "^Azure ", "" -replace "^Microsoft ", ""))
  if ($overrides.ContainsKey($Id)) {
    foreach ($v in $overrides[$Id]) { [void]$values.Add($v) }
  }
  return $values.ToArray()
}

function Find-BestSvg($FileInfos, [string]$Id, [string]$Label) {
  $candidates = Get-CandidateValues $Id $Label
  $candidateNorms = @($candidates | ForEach-Object { Normalize-Text $_ } | Where-Object { $_ })
  $tokens = Get-CoreTokens $candidates
  $best = $null
  $bestScore = 0

  foreach ($file in $FileInfos) {
    $score = 0
    foreach ($cand in $candidateNorms) {
      if ($file.Norm -eq $cand) { $score += 220 + $cand.Length }
      elseif ($file.Norm.Contains($cand)) { $score += 130 + $cand.Length }
      elseif ($cand.Contains($file.Norm) -and $file.Norm.Length -gt 5) { $score += 60 + $file.Norm.Length }
    }

    $matched = 0
    foreach ($token in $tokens) {
      $normToken = Normalize-Text $token
      if ($normToken -and $file.Norm.Contains($normToken)) {
        $matched++
        $score += 14
      }
    }
    if ($tokens.Length -gt 0 -and $matched -eq $tokens.Length) { $score += 50 }
    if ($file.Path -match "\\Icons\\") { $score += 2 }

    if ($score -gt $bestScore) {
      $bestScore = $score
      $best = $file
    }
  }

  if ($bestScore -lt 35) { return $null }
  return $best
}

New-Item -ItemType Directory -Force -Path $WorkRoot | Out-Null
if (Test-Path $ExtractPath) { Remove-Item -Recurse -Force $ExtractPath }
New-Item -ItemType Directory -Force -Path $ExtractPath | Out-Null

Write-Host "Downloading Azure icon set..."
Invoke-WebRequest -Uri $Url -OutFile $ZipPath -UseBasicParsing

Write-Host "Extracting icon set..."
Expand-Archive -Path $ZipPath -DestinationPath $ExtractPath -Force

$manifest = Get-Content -Raw -Path $ManifestPath | ConvertFrom-Json
$services = $manifest.services.PSObject.Properties
$svgFiles = Get-ChildItem -Path $ExtractPath -Recurse -Filter "*.svg"
$fileInfos = foreach ($svg in $svgFiles) {
  [PSCustomObject]@{
    Path = $svg.FullName
    BaseName = $svg.BaseName
    Norm = Normalize-Text $svg.BaseName
  }
}

$copied = New-Object System.Collections.Generic.List[string]
$missing = New-Object System.Collections.Generic.List[string]

foreach ($service in $services) {
  $id = $service.Name
  $label = [string]$service.Value.label
  $match = Find-BestSvg $fileInfos $id $label
  if ($null -eq $match) {
    [void]$missing.Add("$id ($label)")
    continue
  }

  $destination = Join-Path $IconRoot "$id.svg"
  Copy-Item -Path $match.Path -Destination $destination -Force
  [void]$copied.Add($id)
}

Write-Host ""
Write-Host "Azure icon curation complete."
Write-Host "Copied:  $($copied.Count)"
Write-Host "Missing: $($missing.Count)"
if ($missing.Count -gt 0) {
  Write-Host ""
  Write-Host "Missing service icons:"
  foreach ($item in $missing) { Write-Host " - $item" }
}

if (!$KeepWork) {
  Remove-Item -Recurse -Force $WorkRoot
}
