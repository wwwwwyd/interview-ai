$ErrorActionPreference = 'Stop'

$repoUrl = (git remote get-url origin 2>$null)
if (-not $repoUrl) {
  Write-Host 'No origin remote found. Run: git remote add origin https://atomgit.com/<username>/interview-ai.git'
  exit 1
}

if (Test-Path dist) {
  Remove-Item -Recurse -Force dist
}

npm run build
if ($LASTEXITCODE -ne 0) {
  exit $LASTEXITCODE
}

Push-Location dist
try {
  git init -b pages
  git add -A
  git commit -m 'static site deploy'
  git push -f $repoUrl pages
} finally {
  Pop-Location
}
