// src/contexts/ExamModeContext.tsx
import { createContext, useContext, useState, useEffect, ReactNode } from 'react';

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
