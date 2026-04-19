# setup_toggle.ps1
# Jalankan dari folder: C:\Users\N191user\Downloads\cscagateway
# Command: .\setup_toggle.ps1

$base = "src"

# 1. Buat folder kalau belum ada
New-Item -ItemType Directory -Force -Path "$base\contexts" | Out-Null
New-Item -ItemType Directory -Force -Path "$base\components\Common" | Out-Null

# 2. Tulis ExamModeContext.tsx
Set-Content -Path "$base\contexts\ExamModeContext.tsx" -Encoding UTF8 -Value @'
import { createContext, useContext, useState, ReactNode } from 'react';

export type ExamMode = 'HSK' | 'TOCFL';

interface ExamModeContextType {
  mode: ExamMode;
  setMode: (mode: ExamMode) => void;
  isHSK: boolean;
  isTOCFL: boolean;
}

const ExamModeContext = createContext<ExamModeContextType>({
  mode: 'HSK',
  setMode: () => {},
  isHSK: true,
  isTOCFL: false,
});

export function ExamModeProvider({ children }: { children: ReactNode }) {
  const [mode, setModeState] = useState<ExamMode>(() => {
    const saved = localStorage.getItem('csca_exam_mode');
    return (saved === 'TOCFL' ? 'TOCFL' : 'HSK') as ExamMode;
  });

  const setMode = (newMode: ExamMode) => {
    setModeState(newMode);
    localStorage.setItem('csca_exam_mode', newMode);
  };

  return (
    <ExamModeContext.Provider value={{
      mode,
      setMode,
      isHSK: mode === 'HSK',
      isTOCFL: mode === 'TOCFL',
    }}>
      {children}
    </ExamModeContext.Provider>
  );
}

export function useExamMode() {
  return useContext(ExamModeContext);
}
'@

# 3. Tulis ExamModeToggle.tsx
Set-Content -Path "$base\components\Common\ExamModeToggle.tsx" -Encoding UTF8 -Value @'
import { useExamMode } from '../../contexts/ExamModeContext';

interface ExamModeToggleProps {
  className?: string;
  compact?: boolean;
}

export function ExamModeToggle({ className = '', compact = false }: ExamModeToggleProps) {
  const { mode, setMode } = useExamMode();

  return (
    <div className={`flex items-center ${className}`}>
      <div className="relative flex items-center bg-white/10 backdrop-blur-md rounded-full p-1 gap-0.5">
        <button
          onClick={() => setMode('HSK')}
          className={`
            relative flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold
            transition-all duration-300
            ${mode === 'HSK'
              ? 'bg-red-600 text-white shadow-lg shadow-red-600/30'
              : 'text-gray-400 hover:text-white'
            }
          `}
        >
          <span>🇨🇳</span>
          {!compact && <span>HSK</span>}
          {!compact && (
            <span className={`text-[10px] font-normal ${mode === 'HSK' ? 'text-red-200' : 'text-gray-500'}`}>
              简体
            </span>
          )}
        </button>

        <div className="w-px h-4 bg-white/20" />

        <button
          onClick={() => setMode('TOCFL')}
          className={`
            relative flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold
            transition-all duration-300
            ${mode === 'TOCFL'
              ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/30'
              : 'text-gray-400 hover:text-white'
            }
          `}
        >
          <span>🇹🇼</span>
          {!compact && <span>TOCFL</span>}
          {!compact && (
            <span className={`text-[10px] font-normal ${mode === 'TOCFL' ? 'text-blue-200' : 'text-gray-500'}`}>
              繁體
            </span>
          )}
        </button>
      </div>

      {!compact && (
        <div className="ml-2 text-[10px] text-gray-500 hidden sm:block">
          {mode === 'HSK' ? 'China · CSC Scholarship' : 'Taiwan · MOE Scholarship'}
        </div>
      )}
    </div>
  );
}
'@

# 4. Patch main.tsx - tambah ExamModeProvider
$mainPath = "$base\main.tsx"
$mainContent = Get-Content $mainPath -Raw

if ($mainContent -notmatch "ExamModeProvider") {
  $mainContent = $mainContent -replace "import App from './App.tsx'", "import App from './App.tsx'`nimport { ExamModeProvider } from './contexts/ExamModeContext'"
  $mainContent = $mainContent -replace "<App />", "<ExamModeProvider>`n      <App />`n    </ExamModeProvider>"
  Set-Content -Path $mainPath -Encoding UTF8 -Value $mainContent
  Write-Host "✅ main.tsx patched" -ForegroundColor Green
} else {
  Write-Host "⏭️  main.tsx sudah ada ExamModeProvider" -ForegroundColor Yellow
}

# 5. Patch HskTocflPage.tsx - tambah ExamModeToggle di header
$hskPath = "$base\components\Landing\HskTocflPage.tsx"
$hskContent = Get-Content $hskPath -Raw

if ($hskContent -notmatch "ExamModeToggle") {
  # Tambah import
  $hskContent = $hskContent -replace "import \{ useState \} from 'react';", "import { useState } from 'react';`nimport { ExamModeToggle } from '../Common/ExamModeToggle';"
  
  # Tambah toggle di sebelah kiri language toggle
  $hskContent = $hskContent -replace "(\{/\* Language Toggle \*/\})", "{ /* Exam Mode Toggle */}`n      <div className=""fixed top-4 right-36 z-50"">`n        <ExamModeToggle />`n      </div>`n      {/* Language Toggle */}"
  
  Set-Content -Path $hskPath -Encoding UTF8 -Value $hskContent
  Write-Host "✅ HskTocflPage.tsx patched" -ForegroundColor Green
} else {
  Write-Host "⏭️  HskTocflPage.tsx sudah ada ExamModeToggle" -ForegroundColor Yellow
}

Write-Host ""
Write-Host "✅ SELESAI! File yang dibuat/diubah:" -ForegroundColor Cyan
Write-Host "   src/contexts/ExamModeContext.tsx" -ForegroundColor White
Write-Host "   src/components/Common/ExamModeToggle.tsx" -ForegroundColor White
Write-Host "   src/main.tsx (patched)" -ForegroundColor White
Write-Host "   src/components/Landing/HskTocflPage.tsx (patched)" -ForegroundColor White
Write-Host ""
Write-Host "Jalankan: npm run dev" -ForegroundColor Yellow
