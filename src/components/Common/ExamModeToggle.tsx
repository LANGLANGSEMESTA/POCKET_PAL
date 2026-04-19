// src/components/Common/ExamModeToggle.tsx
import { useExamMode } from '../../contexts/ExamModeContext';

interface ExamModeToggleProps {
  className?: string;
  compact?: boolean;
}

export function ExamModeToggle({ className = '', compact = false }: ExamModeToggleProps) {
  const { mode, setMode } = useExamMode();

  return (
    <div className={`flex items-center ${className}`} style={{ fontFamily: "'Microsoft YaHei', 'PingFang SC', 'Noto Sans SC', sans-serif" }}>
      <div className="relative flex items-center bg-white/10 backdrop-blur-md rounded-full p-1 gap-0.5">
        {/* HSK Button */}
        <button
          onClick={() => setMode('HSK')}
          style={{ fontFamily: "'Microsoft YaHei', 'PingFang SC', 'Noto Sans SC', sans-serif" }}
          className={`
            relative flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold
            transition-all duration-300
            ${mode === 'HSK'
              ? 'bg-red-600 text-white shadow-lg shadow-red-600/30'
              : 'text-gray-400 hover:text-white'
            }
          `}
        >
          <span>ðŸ‡¨ðŸ‡³</span>
          {!compact && <span>HSK</span>}
          {!compact && (
            <span style={{ fontFamily: "'Microsoft YaHei', 'PingFang SC', sans-serif" }} className={`text-[10px] font-normal ${mode === 'HSK' ? 'text-red-200' : 'text-gray-500'}`}>
              ç®€ä½“
            </span>
          )}
        </button>

        {/* Divider */}
        <div className="w-px h-4 bg-white/20" />

        {/* TOCFL Button */}
        <button
          onClick={() => setMode('TOCFL')}
          style={{ fontFamily: "'Microsoft YaHei', 'PingFang SC', 'Noto Sans SC', sans-serif" }}
          className={`
            relative flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold
            transition-all duration-300
            ${mode === 'TOCFL'
              ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/30'
              : 'text-gray-400 hover:text-white'
            }
          `}
        >
          <span>ðŸ‡¹ðŸ‡¼</span>
          {!compact && <span>TOCFL</span>}
          {!compact && (
            <span style={{ fontFamily: "'Microsoft YaHei', 'PingFang SC', sans-serif" }} className={`text-[10px] font-normal ${mode === 'TOCFL' ? 'text-blue-200' : 'text-gray-500'}`}>
              ç¹é«”
            </span>
          )}
        </button>
      </div>

      {!compact && (
        <div className="ml-2 text-[10px] text-gray-500 hidden sm:block">
          {mode === 'HSK' ? 'China Â· CSC Scholarship' : 'Taiwan Â· MOE Scholarship'}
        </div>
      )}
    </div>
  );
}
