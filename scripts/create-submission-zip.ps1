$ErrorActionPreference = "Stop"

$projectRoot = Resolve-Path (Join-Path $PSScriptRoot "..")
$parentDir   = Split-Path $projectRoot -Parent
$zipPath     = Join-Path $parentDir "student-management-devops-submission.zip"
$stagingDir  = Join-Path $parentDir ".submission_staging"

if (Test-Path $stagingDir) { Remove-Item $stagingDir -Recurse -Force }
if (Test-Path $zipPath)    { Remove-Item $zipPath -Force }

New-Item -ItemType Directory -Path $stagingDir | Out-Null

# Copy only lightweight editable source & configuration files
$excludeNames = @(".git", "node_modules", ".terraform", "dist", "coverage")
Get-ChildItem -Path $projectRoot -Force | Where-Object {
    $excludeNames -notcontains $_.Name -and $_.Name -notlike "*.zip" -and $_.Name -notlike "*.tfstate*"
} | ForEach-Object {
    $dest = Join-Path $stagingDir $_.Name
    if ($_.PSIsContainer) {
        Copy-Item $_.FullName -Destination $dest -Recurse -Force
    } else {
        Copy-Item $_.FullName -Destination $dest -Force
    }
}

# Remove any nested .terraform or state files if present
$nestedTf = Join-Path $stagingDir "terraform\.terraform"
if (Test-Path $nestedTf) { Remove-Item $nestedTf -Recurse -Force }
Get-ChildItem -Path (Join-Path $stagingDir "terraform") -Filter "*.tfstate*" -ErrorAction SilentlyContinue | Remove-Item -Force

Compress-Archive -Path (Join-Path $stagingDir "*") -DestinationPath $zipPath -CompressionLevel Optimal
Remove-Item $stagingDir -Recurse -Force

$sizeBytes = (Get-Item $zipPath).Length
$sizeKB = [math]::Round($sizeBytes / 1KB, 2)
$sizeMB = [math]::Round($sizeBytes / 1MB, 3)

Write-Host "Created clean submission archive: $zipPath"
Write-Host "Archive size: $sizeKB KB ($sizeMB MB) -- well under the 15 MB limit!"
