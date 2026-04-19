# INSTRUKSI INTEGRASI ExamModeToggle

## 1. Salin file ke project
- `ExamModeContext.tsx` → `src/contexts/ExamModeContext.tsx`
- `ExamModeToggle.tsx`  → `src/components/Common/ExamModeToggle.tsx`

## 2. Wrap App dengan ExamModeProvider di `src/main.tsx`

```tsx
// src/main.tsx
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { ExamModeProvider } from './contexts/ExamModeContext'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ExamModeProvider>
      <App />
    </ExamModeProvider>
  </StrictMode>,
)
```

## 3. Tambah toggle di HskTocflPage (sudah ada language toggle, tambah di sebelahnya)

```tsx
// src/components/Landing/HskTocflPage.tsx
// Tambah import:
import { ExamModeToggle } from '../Common/ExamModeToggle';

// Di dalam component, tambah toggle di area header (setelah language toggle):
<div className="fixed top-4 right-4 z-50 flex items-center gap-2">
  {/* Exam Mode Toggle */}
  <ExamModeToggle />
  
  {/* Language Toggle (existing) */}
  <div className="flex gap-1 bg-white/10 backdrop-blur-md rounded-full p-1">
    {(['id','en','zh'] as const).map(l => (
      <button key={l} onClick={() => setLang(l)} className={`px-3 py-1 rounded-full text-xs font-bold transition-all ${lang===l ? 'bg-yellow-500 text-black' : 'text-gray-400 hover:text-white'}`}>
        {l==='id'?'🇮🇩 ID':l==='en'?'🇬🇧 EN':'🇨🇳 ZH'}
      </button>
    ))}
  </div>
</div>
```

## 4. Tambah toggle di Dashboard (kalau ada header/navbar)

```tsx
// Di mana pun ada header Dashboard:
import { ExamModeToggle } from '../Common/ExamModeToggle';

// Dalam JSX header:
<ExamModeToggle className="ml-4" />
```

## 5. Pakai mode di komponen lain

```tsx
import { useExamMode } from '../../contexts/ExamModeContext';

function SomeComponent() {
  const { mode, isHSK, isTOCFL } = useExamMode();

  return (
    <div>
      {isHSK && <span>简体中文 content</span>}
      {isTOCFL && <span>繁體中文 content</span>}
      
      {/* Atau untuk query Supabase: */}
      // WHERE exam_type = '{mode}'  // 'HSK' atau 'TOCFL'
    </div>
  );
}
```

## 6. Query Supabase berdasarkan mode

```tsx
const { mode } = useExamMode();

const { data } = await supabase
  .from('question_bank_hsk_tocfl')
  .select('*')
  .eq('exam_type', mode)        // 'HSK' atau 'TOCFL'
  .eq('level_hsk', 'HSK1')     // kalau HSK
  .order('set_number')
  .limit(40);
```
