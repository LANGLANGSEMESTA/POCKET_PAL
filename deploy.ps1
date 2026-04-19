# deploy.ps1
# Jalankan dari folder: C:\Users\N191user\Downloads\cscagateway
# Usage: .\deploy.ps1
# Script ini copy semua file dari Downloads ke project tanpa BOM

function CopyNoBOM {
    param($src, $dst)
    if (Test-Path $src) {
        $content = [System.IO.File]::ReadAllText($src)
        $dir = Split-Path $dst -Parent
        if ($dir -and !(Test-Path $dir)) {
            New-Item -ItemType Directory -Force -Path $dir | Out-Null
        }
        [System.IO.File]::WriteAllText($dst, $content, [System.Text.UTF8Encoding]::new($false))
        Write-Host "✅ $dst" -ForegroundColor Green
    } else {
        Write-Host "⏭️  SKIP (not found): $src" -ForegroundColor Yellow
    }
}

$dl = "$env:USERPROFILE\Downloads"

Write-Host "🚀 Deploying CSCA Gateway files..." -ForegroundColor Cyan

# Auth
CopyNoBOM "$dl\Login.tsx"              "src\components\Auth\Login.tsx"
CopyNoBOM "$dl\MultiStepRegister.tsx"  "src\components\Auth\MultiStepRegister.tsx"

# Common
CopyNoBOM "$dl\ExamModeToggle.tsx"     "src\components\Common\ExamModeToggle.tsx"

# Contexts
CopyNoBOM "$dl\ExamModeContext.tsx"    "src\contexts\ExamModeContext.tsx"

# Dashboard
CopyNoBOM "$dl\Dashboard.tsx"          "src\components\Dashboard\Dashboard.tsx"

# Exam
CopyNoBOM "$dl\HskSimulator.tsx"       "src\components\Exam\HskSimulator.tsx"

# Landing
CopyNoBOM "$dl\LandingPage.tsx"        "src\components\Landing\LandingPage.tsx"
CopyNoBOM "$dl\HskTocflPage.tsx"       "src\components\Landing\HskTocflPage.tsx"

# Root
CopyNoBOM "$dl\App.tsx"               "src\App.tsx"
CopyNoBOM "$dl\index.css"             "src\index.css"

Write-Host ""
Write-Host "✅ Done! All files deployed without BOM." -ForegroundColor Cyan
