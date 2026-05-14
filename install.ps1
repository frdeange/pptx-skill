#!/usr/bin/env pwsh
# install.ps1 — Set up pptx-skill for GitHub Copilot CLI on Windows.
#
# Usage:
#   .\install.ps1            # normal install
#   .\install.ps1 -Force     # remove and recreate an existing skill junction
#   .\install.ps1 -SkipChecks
#
# Requires: Python 3.10+, Node.js 18+, Microsoft PowerPoint desktop.
# Does NOT require admin / Developer Mode — uses a directory junction.

[CmdletBinding()]
param(
  [switch]$SkipChecks,
  [switch]$Force
)

$ErrorActionPreference = "Stop"
$repoRoot = $PSScriptRoot

Write-Host ""
Write-Host "=== pptx-skill installer ===" -ForegroundColor Cyan
Write-Host "Repo root: $repoRoot"
Write-Host ""

# Step 1: Prerequisites
if (-not $SkipChecks) {
  Write-Host "[1/5] Checking prerequisites..." -ForegroundColor Cyan
  try {
    $py = (python --version 2>&1) -join " "
    Write-Host "  Python:  $py"
  } catch {
    throw "Python not found in PATH. Install Python 3.10+ from https://www.python.org/downloads/"
  }
  try {
    $node = (node --version 2>&1) -join " "
    Write-Host "  Node.js: $node"
  } catch {
    throw "Node.js not found in PATH. Install Node.js 18+ from https://nodejs.org/"
  }
  Write-Host ""
}

# Step 2: Python packages
Write-Host "[2/5] Installing Python packages..." -ForegroundColor Cyan
python -m pip install --upgrade pip
python -m pip install pywin32 "markitdown[pptx]" Pillow defusedxml
Write-Host ""

# Step 3: Node packages
Write-Host "[3/5] Installing npm packages..." -ForegroundColor Cyan
Push-Location $repoRoot
try { npm install } finally { Pop-Location }
Write-Host ""

# Step 4: Skill junction in ~/.copilot/skills/pptx-rich
Write-Host "[4/5] Linking skill into Copilot CLI..." -ForegroundColor Cyan
$skillsRoot = Join-Path $env:USERPROFILE ".copilot\skills"
New-Item -ItemType Directory -Force -Path $skillsRoot | Out-Null
$linkPath = Join-Path $skillsRoot "pptx-rich"

if (Test-Path $linkPath) {
  if ($Force) {
    Write-Host "  Removing existing $linkPath ..." -ForegroundColor Yellow
    Remove-Item $linkPath -Force -Recurse
  } else {
    Write-Host "  Already exists at $linkPath — leaving as is. Use -Force to recreate." -ForegroundColor Yellow
  }
}

if (-not (Test-Path $linkPath)) {
  $out = cmd /c "mklink /J `"$linkPath`" `"$repoRoot`""
  Write-Host "  $out"
}
Write-Host ""

# Step 5: Verify PowerPoint COM
Write-Host "[5/5] Verifying environment..." -ForegroundColor Cyan
try {
  & python "$repoRoot\scripts\office\powerpoint.py" check-env
} catch {
  Write-Host "  (check-env failed — make sure Microsoft PowerPoint desktop is installed)" -ForegroundColor Yellow
}
Write-Host ""

Write-Host "=== Done! ===" -ForegroundColor Green
Write-Host ""
Write-Host "Next steps:" -ForegroundColor Cyan
Write-Host "  1. In Copilot CLI, run:  /skills reload"
Write-Host "  2. Verify with:          /skills info pptx-rich"
Write-Host "  3. Try it:               /pptx-rich build a pitch deck for an AI startup with the microsoft-azure theme"
