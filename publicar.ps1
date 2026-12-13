# Publica o Caçapava Resolve na Vercel (https://cacapava-resolve.vercel.app)
# Uso: clique com o botão direito > "Executar com PowerShell"
#   ou no terminal:  .\publicar.ps1

$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $MyInvocation.MyCommand.Path
Set-Location $root

Write-Host "1/3 Montando pasta dist..." -ForegroundColor Cyan
if (Test-Path "$root\dist") { Remove-Item -Recurse -Force "$root\dist" }
New-Item -ItemType Directory "$root\dist" | Out-Null
Copy-Item "$root\index.html", "$root\admin.html", "$root\manifest.webmanifest", "$root\sw.js", `
          "$root\robots.txt", "$root\sitemap.xml" -Destination "$root\dist"
Copy-Item "$root\css", "$root\js", "$root\assets" -Destination "$root\dist" -Recurse

Write-Host "2/3 Preparando envio..." -ForegroundColor Cyan
$tmp = Join-Path $env:TEMP "opencode\cr-deploy"
if (Test-Path $tmp) { Remove-Item -Recurse -Force $tmp }
New-Item -ItemType Directory $tmp -Force | Out-Null
Copy-Item "$root\dist\*" $tmp -Recurse -Force
New-Item -ItemType Directory "$tmp\.vercel" -Force | Out-Null
Copy-Item "$root\.vercel\project.json" "$tmp\.vercel\project.json"

Write-Host "3/3 Publicando na Vercel..." -ForegroundColor Cyan
Push-Location $tmp
try {
  vercel deploy --prod --yes
} finally {
  Pop-Location
}

Write-Host ""
Write-Host "Pronto! Site no ar em https://cacapava-resolve.vercel.app" -ForegroundColor Green
Write-Host "Se o QR code precisar ser refeito: python divulgacao/gerar-materiais.py" -ForegroundColor DarkGray
