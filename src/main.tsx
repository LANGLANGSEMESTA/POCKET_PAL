import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx'
import { ExamModeProvider } from './contexts/ExamModeContext';
import './index.css';
import { LanguageProvider } from './contexts/LanguageContext';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <LanguageProvider>
      <ExamModeProvider>
      <App />
    </ExamModeProvider>
    </LanguageProvider>
  </StrictMode>
);

