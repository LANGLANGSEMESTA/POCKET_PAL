  // src/components/Exam/HskSimulator.tsx
  import { useState, useEffect, useRef, useCallback } from 'react';
  import { supabase } from '../../lib/supabase';
  import { useAuth } from '../../contexts/AuthContext';
  import { ArrowLeft, Volume2, VolumeX, ChevronRight, ChevronLeft, CheckCircle, XCircle, RotateCcw, Trophy, Mic } from 'lucide-react';

  interface HskSimulatorProps {
  level: 'HSK1' | 'HSK2' | 'HSK3';
    onBack: () => void;
  }

  interface Question {
    id: string;
    skill: string;
    question_type: string;
    part_number: number;
    set_number: number;
    question_text: string;
    term_traditional: string;
    pinyin: string;
    audio_script: string | null;
    image_options: ImageOption[] | null;
    options: string[];
    correct_answer: string;
    explanation_en: string;
  }

  interface ImageOption {
    emoji: string;
    word_zh: string;
    word_traditional: string;
    pinyin: string;
    en: string;
    is_correct: boolean;
  }

  interface Answer {
    questionId: string;
    selected: string;
    isCorrect: boolean;
  }

  type Phase = 'intro' | 'exam' | 'result';

  const LEVEL_CONFIG = {
    HSK1: {
      label: 'HSK Level 1',
      color: '#C62828',
      bgColor: '#FFF5F5',
      questionCount: 40,
      parts: ['L1_P1','L1_P2','L1_P3','L1_P4','L1_R1','L1_R2','L1_R3','L1_R4'],
      description: 'Listening & Reading — Basic vocabulary, everyday objects and situations',
      badge: '🏅 Beginner',
    },
    HSK2: {
      label: 'HSK Level 2',
      color: '#1565C0',
      bgColor: '#F0F4FF',
      questionCount: 60,
      parts: ['L2_P1','L2_P2','L2_P3','L2_P4','L2_R1','L2_R2','L2_R3','L2_R4','L2_W1','L2_W2'],
      description: 'Listening, Reading & Writing — Elementary communication skills',
      badge: '🥈 Elementary',
    HSK3: {
      label: 'HSK Level 3',
      color: '#2E7D32',
      bgColor: '#F1F8F1',
      questionCount: 80,
      parts: ['L3_P1','L3_P2','L3_P3','L3_P4','L3_R1','L3_R2','L3_R3','L3_R4','L3_W1','L3_W2'],
      description: 'Listening, Reading & Writing — Intermediate communication skills',
      badge: '🥇 Intermediate',
     
    },
  };

  const SKILL_LABELS: Record<string, string> = {
    listening: '🎧 Listening',
    reading: '📖 Reading',
    writing: '✏️ Writing',
  };

  const TYPE_LABELS: Record<string, string> = {
    L1_P1: 'Listen & Judge',   L1_P2: 'Listen & Choose',
    L1_P3: 'Listen & Choose',  L1_P4: 'Listen & Answer',
    L1_R1: 'Read & Judge',     L1_R2: 'Read & Choose',
    L1_R3: 'Fill in Blank',    L1_R4: 'Fill in Blank',
    L2_P1: 'Listen & Judge',   L2_P2: 'Listen & Choose',
    L2_P3: 'Listen & Answer',  L2_R1: 'Read & Choose',
    L2_R2: 'Fill in Blank',    L2_R3: 'True or False',
    L2_R4: 'Match Sentences',  L2_W1: 'Write Character',
    L2_W2: 'Write from Hint',
  };

  export function HskSimulator({ level, onBack }: HskSimulatorProps) {
    const { user } = useAuth();
    const config = LEVEL_CONFIG[level];

    const [phase, setPhase] = useState<Phase>('intro');
    const [questions, setQuestions] = useState<Question[]>([]);
    const [currentIdx, setCurrentIdx] = useState(0);
    const [answers, setAnswers] = useState<Record<string, Answer>>({});
    const [loading, setLoading] = useState(false);
    const [audioEnabled, setAudioEnabled] = useState(true);
    const [isPlaying, setIsPlaying] = useState(false);
    const [writeInput, setWriteInput] = useState('');
    const [showAnswer, setShowAnswer] = useState(false);
    const [sessionId, setSessionId] = useState<string | null>(null);
    const synthRef = useRef<SpeechSynthesis | null>(null);

    useEffect(() => {
      synthRef.current = window.speechSynthesis;
      return () => synthRef.current?.cancel();
    }, []);

    // Load questions
    const loadQuestions = async () => {
      setLoading(true);
      try {
        console.log('Loading questions for level:', level);
        const { data, error } = await supabase
          .from('question_bank_hsk_tocfl')
          .select('*')
          .eq('exam_type', 'HSK')
          .eq('level_hsk', level)
          .order('question_type')
          .order('set_number');

        console.log('Query result:', { dataLength: data?.length, error });
        if (error) throw error;

        // Supabase client auto-parses JSONB fields
        // Handle both string and object cases
        const parsed = (data || []).map((q: any) => ({
          ...q,
          image_options: q.image_options
            ? (typeof q.image_options === 'string' ? JSON.parse(q.image_options) : q.image_options)
            : null,
          options: q.options
            ? (typeof q.options === 'string' ? JSON.parse(q.options) : q.options)
            : [],
        }));

        // Pick balanced set: ~5 per type
        const byType: Record<string, Question[]> = {};
        parsed.forEach((q: Question) => {
          if (!byType[q.question_type]) byType[q.question_type] = [];
          byType[q.question_type].push(q);
        });

        const selected: Question[] = [];
        Object.values(byType).forEach(pool => {
          const shuffled = [...pool].sort(() => Math.random() - 0.5);
          selected.push(...shuffled.slice(0, 5));
        });

        const finalQ = selected.sort(() => Math.random() - 0.5);
        setQuestions(finalQ);
        
        if (finalQ.length === 0) {
          alert('Tidak ada soal ditemukan untuk level ini. Pastikan bank soal sudah di-insert ke Supabase.');
          return;
        }

        setCurrentIdx(0);
        setAnswers({});

        // Session tracking (optional - table may not exist yet)
        try {
          const { data: sess } = await supabase
            .from('hsk_sessions')
            .insert({ user_id: user?.id, level, started_at: new Date().toISOString() })
            .select('id')
            .single();
          if (sess) setSessionId(sess.id);
        } catch (_) {
          // hsk_sessions table not available, continue without session tracking
        }

        // Only switch to exam phase after everything is ready
        setPhase('exam');

      } catch (err: any) {
        console.error('HskSimulator loadQuestions error:', err);
        console.error('Error message:', err?.message);
        console.error('Error details:', JSON.stringify(err));
        alert('Error: ' + (err?.message || JSON.stringify(err)));
      } finally {
        setLoading(false);
      }
    };

    const startExam = async () => {
      await loadQuestions();
      // Phase will be set inside loadQuestions if successful
    };

    // TTS
    const speak = useCallback((text: string) => {
      if (!audioEnabled || !synthRef.current || !text) return;
      synthRef.current.cancel();
      setIsPlaying(true);
      const utter = new SpeechSynthesisUtterance(text);
      utter.lang = 'zh-CN';
      utter.rate = 0.85;
      utter.pitch = 1;
      // Try to find Chinese voice
      const voices = synthRef.current.getVoices();
      const zhVoice = voices.find(v => v.lang.startsWith('zh'));
      if (zhVoice) utter.voice = zhVoice;
      utter.onend = () => setIsPlaying(false);
      utter.onerror = () => setIsPlaying(false);
      synthRef.current.speak(utter);
    }, [audioEnabled]);

    const currentQ = questions[currentIdx];

    // Auto-play audio for listening questions  
    useEffect(() => {
      if (phase !== 'exam' || !currentQ || questions.length === 0) return;
      if (currentQ.skill === 'listening' && currentQ.audio_script) {
        setTimeout(() => speak(currentQ.audio_script!), 500);
      }
    }, [currentIdx, phase, currentQ]);

    const handleAnswer = (selected: string) => {
      if (!currentQ || answers[currentQ.id]) return;
      const isCorrect = selected === currentQ.correct_answer ||
        selected.startsWith(currentQ.correct_answer.split('.')[0].trim());
      setAnswers(prev => ({
        ...prev,
        [currentQ.id]: { questionId: currentQ.id, selected, isCorrect }
      }));
      setShowAnswer(true);
    };

    const handleWriteSubmit = () => {
      if (!currentQ || !writeInput.trim()) return;
      const isCorrect = writeInput.trim() === currentQ.correct_answer.trim();
      setAnswers(prev => ({
        ...prev,
        [currentQ.id]: { questionId: currentQ.id, selected: writeInput.trim(), isCorrect }
      }));
      setShowAnswer(true);
    };

    const nextQuestion = () => {
      setShowAnswer(false);
      setWriteInput('');
      if (currentIdx < questions.length - 1) {
        setCurrentIdx(prev => prev + 1);
      } else {
        finishExam();
      }
    };

    const finishExam = async () => {
      setPhase('result');
      // Save session results (optional)
      if (sessionId) {
        try {
          const correct = Object.values(answers).filter(a => a.isCorrect).length;
          await supabase.from('hsk_sessions').update({
            completed_at: new Date().toISOString(),
            total_questions: questions.length,
            correct_answers: correct,
            score_percentage: Math.round((correct / questions.length) * 100),
          }).eq('id', sessionId);
        } catch (_) {}
      }
    };

    const restart = () => {
      setPhase('intro');
      setQuestions([]);
      setAnswers({});
      setCurrentIdx(0);
      setShowAnswer(false);
      setWriteInput('');
      synthRef.current?.cancel();
    };

    // ── RESULT ────────────────────────────────────────────────
    if (phase === 'result') {
      const total = questions.length;
      const correct = Object.values(answers).filter(a => a.isCorrect).length;
      const pct = Math.round((correct / total) * 100);
      const grade = pct >= 80 ? '优秀 Excellent' : pct >= 60 ? '良好 Good' : '继续努力 Keep Going';
      const gradeColor = pct >= 80 ? '#16a34a' : pct >= 60 ? '#d97706' : '#dc2626';

      return (
        <div className="min-h-screen bg-gradient-to-br from-[#0A0E1A] to-[#1a1f35] flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-8 max-w-lg w-full shadow-2xl text-center">
            <Trophy className="w-20 h-20 mx-auto mb-4" style={{ color: config.color }} />
            <h2 className="text-3xl font-bold text-gray-900 mb-2">{config.label} Complete!</h2>
            <div className="text-6xl font-black mb-2" style={{ color: gradeColor }}>{pct}%</div>
            <div className="text-lg font-semibold mb-1" style={{ color: gradeColor }}>{grade}</div>
            <div className="text-gray-500 mb-6">{correct} / {total} correct</div>

            {/* Score breakdown by skill */}
            {['listening','reading','writing'].map(skill => {
              const skillQs = questions.filter(q => q.skill === skill);
              if (!skillQs.length) return null;
              const skillCorrect = skillQs.filter(q => answers[q.id]?.isCorrect).length;
              const skillPct = Math.round((skillCorrect/skillQs.length)*100);
              return (
                <div key={skill} className="flex items-center gap-3 mb-2">
                  <span className="text-sm w-24 text-left text-gray-600">{SKILL_LABELS[skill]}</span>
                  <div className="flex-1 bg-gray-100 rounded-full h-3">
                    <div className="h-3 rounded-full transition-all" style={{ width:`${skillPct}%`, backgroundColor: config.color }} />
                  </div>
                  <span className="text-sm font-bold w-10 text-right" style={{ color: config.color }}>{skillPct}%</span>
                </div>
              );
            })}

            <div className="flex gap-3 mt-8">
              <button onClick={restart} className="flex-1 py-3 border-2 rounded-xl font-semibold text-gray-700 hover:bg-gray-50 flex items-center justify-center gap-2">
                <RotateCcw className="w-4 h-4" /> Try Again
              </button>
              <button onClick={onBack} className="flex-1 py-3 rounded-xl font-semibold text-white flex items-center justify-center gap-2" style={{ backgroundColor: config.color }}>
                Back to Dashboard
              </button>
            </div>
          </div>
        </div>
      );
    }

    // ── INTRO ────────────────────────────────────────────────
    if (phase === 'intro') {
      return (
        <div className="min-h-screen bg-gradient-to-br from-[#0A0E1A] to-[#1a1f35] flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-8 max-w-md w-full shadow-2xl">
            <button onClick={onBack} className="flex items-center gap-2 text-gray-500 hover:text-gray-800 mb-6">
              <ArrowLeft className="w-4 h-4" /> Back
            </button>
            <div className="text-center mb-6">
              <div className="text-5xl mb-3">🇨🇳</div>
              <h1 className="text-3xl font-black text-gray-900">{config.label}</h1>
              <p className="text-gray-500 mt-2">{config.description}</p>
              <div className="mt-3 inline-block px-3 py-1 rounded-full text-sm font-semibold text-white" style={{ backgroundColor: config.color }}>
                {config.badge}
              </div>
            </div>

            <div className="bg-gray-50 rounded-2xl p-4 mb-6 space-y-3">
              <div className="flex justify-between text-sm">
                <span className="text-gray-500">Questions</span>
                <span className="font-bold text-gray-900">~{Object.keys(LEVEL_CONFIG[level].parts).length * 5} soal</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-gray-500">Skills</span>
                <span className="font-bold text-gray-900">{level === 'HSK1' ? 'Listening + Reading' : 'Listening + Reading + Writing'}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-gray-500">Audio</span>
                <span className="font-bold text-gray-900">Web Speech API (Browser TTS)</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-gray-500">Format</span>
                <span className="font-bold text-gray-900">Official CTI HSK 3.0</span>
              </div>
            </div>

            <button
              onClick={startExam}
              disabled={loading}
              className="w-full py-4 rounded-2xl font-bold text-white text-lg transition-all hover:opacity-90 disabled:opacity-50"
              style={{ backgroundColor: config.color }}
            >
              {loading ? 'Loading questions...' : 'Start Exam →'}
            </button>
          </div>
        </div>
      );
    }

    // ── EXAM ────────────────────────────────────────────────
    if (!currentQ) return null;

    const isListening = currentQ.skill === 'listening';
    const isWriting = currentQ.skill === 'writing';
    const isWriteType = currentQ.question_type === 'L2_W1' || currentQ.question_type === 'L2_W2';
    const answered = !!answers[currentQ.id];
    const progress = ((currentIdx) / questions.length) * 100;

    return (
      <div className="min-h-screen" style={{ backgroundColor: config.bgColor }}>
        {/* Header */}
        <div className="sticky top-0 z-10 bg-white border-b border-gray-200 shadow-sm">
          <div className="max-w-2xl mx-auto px-4 py-3">
            <div className="flex items-center justify-between mb-2">
              <button onClick={onBack} className="flex items-center gap-1 text-gray-500 hover:text-gray-800">
                <ArrowLeft className="w-4 h-4" />
              </button>
              <div className="text-center">
                <div className="text-sm font-bold" style={{ color: config.color }}>{config.label}</div>
                <div className="text-xs text-gray-400">{currentIdx + 1} / {questions.length}</div>
              </div>
              <button
                onClick={() => { setAudioEnabled(p => !p); synthRef.current?.cancel(); }}
                className="p-2 rounded-full bg-gray-100 hover:bg-gray-200"
              >
                {audioEnabled ? <Volume2 className="w-4 h-4 text-gray-600" /> : <VolumeX className="w-4 h-4 text-gray-400" />}
              </button>
            </div>
            {/* Progress bar */}
            <div className="w-full bg-gray-100 rounded-full h-1.5">
              <div className="h-1.5 rounded-full transition-all duration-500" style={{ width: `${progress}%`, backgroundColor: config.color }} />
            </div>
          </div>
        </div>

        <div className="max-w-2xl mx-auto px-4 py-6">
          {/* Question type badge */}
          <div className="flex items-center gap-2 mb-4">
            <span className="px-3 py-1 rounded-full text-xs font-semibold text-white" style={{ backgroundColor: config.color }}>
              {SKILL_LABELS[currentQ.skill]}
            </span>
            <span className="px-3 py-1 rounded-full text-xs font-semibold bg-gray-200 text-gray-600">
              {TYPE_LABELS[currentQ.question_type] || currentQ.question_type}
            </span>
          </div>

          {/* Question card */}
          <div className="bg-white rounded-2xl shadow-md p-6 mb-4">
            {/* Instruction */}
            <p className="text-gray-600 text-sm mb-4">{currentQ.question_text}</p>

            {/* Audio play button for listening */}
            {isListening && currentQ.audio_script && (
              <button
                onClick={() => speak(currentQ.audio_script!)}
                className={`w-full py-4 rounded-xl mb-4 flex items-center justify-center gap-3 font-semibold transition-all ${
                  isPlaying
                    ? 'bg-green-50 border-2 border-green-400 text-green-700'
                    : 'border-2 border-dashed border-gray-300 text-gray-500 hover:border-gray-400'
                }`}
              >
                <Volume2 className={`w-5 h-5 ${isPlaying ? 'animate-pulse' : ''}`} />
                {isPlaying ? 'Playing audio...' : 'Play Audio 🔊'}
              </button>
            )}

            {/* Image options (single or multiple) */}
            {currentQ.image_options && (
              <div className={`grid gap-3 mb-4 ${currentQ.image_options.length === 1 ? 'grid-cols-1' : currentQ.image_options.length <= 3 ? 'grid-cols-3' : 'grid-cols-3'}`}>
                {currentQ.image_options.map((img, i) => (
                  <div key={i} className="text-center p-3 bg-gray-50 rounded-xl border-2 border-gray-100">
                    <div className="text-4xl mb-1">{img.emoji}</div>
                    <div className="text-xs text-gray-500">{img.word_zh}</div>
                  </div>
                ))}
              </div>
            )}

            {/* Writing input */}
            {isWriteType && !answered && (
              <div className="mb-4">
                {currentQ.question_type === 'L2_W1' && currentQ.image_options && (
                  <div className="text-center mb-3">
                    <div className="text-6xl">{currentQ.image_options[0]?.emoji}</div>
                    <div className="text-sm text-gray-400 mt-1">Write the Chinese character(s)</div>
                  </div>
                )}
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={writeInput}
                    onChange={e => setWriteInput(e.target.value)}
                    onKeyDown={e => e.key === 'Enter' && handleWriteSubmit()}
                    placeholder="Type Chinese characters..."
                    className="flex-1 px-4 py-3 border-2 border-gray-200 rounded-xl text-lg focus:outline-none focus:border-blue-400"
                    style={{ fontFamily: "'Microsoft YaHei', 'Noto Sans SC', sans-serif" }}
                    autoFocus
                  />
                  <button
                    onClick={handleWriteSubmit}
                    disabled={!writeInput.trim()}
                    className="px-4 py-3 rounded-xl font-bold text-white disabled:opacity-40"
                    style={{ backgroundColor: config.color }}
                  >
                    <ChevronRight className="w-5 h-5" />
                  </button>
                </div>
                <p className="text-xs text-gray-400 mt-1">Pinyin hint: {currentQ.pinyin}</p>
              </div>
            )}

            {/* Options (A/B/C or T/F) */}
            {!isWriteType && currentQ.options.length > 0 && (
              <div className={`grid gap-2 ${currentQ.options.length <= 2 ? 'grid-cols-2' : currentQ.options.length <= 3 ? 'grid-cols-3' : 'grid-cols-1'}`}>
                {currentQ.options.map((opt, i) => {
                  const isSelected = answers[currentQ.id]?.selected === opt;
                  const isCorrectOpt = opt.startsWith(currentQ.correct_answer.split('.')[0].trim()) ||
                    opt === currentQ.correct_answer;
                  let btnStyle = 'border-2 border-gray-200 bg-gray-50 text-gray-700 hover:border-gray-400';
                  if (answered) {
                    if (isCorrectOpt) btnStyle = 'border-2 border-green-500 bg-green-50 text-green-800';
                    else if (isSelected) btnStyle = 'border-2 border-red-400 bg-red-50 text-red-700';
                    else btnStyle = 'border-2 border-gray-100 bg-gray-50 text-gray-400';
                  } else if (isSelected) {
                    btnStyle = 'border-2 bg-blue-50 text-blue-700';
                  }
                  return (
                    <button
                      key={i}
                      onClick={() => !answered && handleAnswer(opt)}
                      disabled={answered}
                      className={`p-4 rounded-xl font-semibold transition-all text-center ${btnStyle}`}
                      style={{ fontFamily: "'Microsoft YaHei', 'Noto Sans SC', sans-serif" }}
                    >
                      {opt}
                      {answered && isCorrectOpt && <CheckCircle className="w-4 h-4 inline ml-2 text-green-600" />}
                      {answered && isSelected && !isCorrectOpt && <XCircle className="w-4 h-4 inline ml-2 text-red-500" />}
                    </button>
                  );
                })}
              </div>
            )}

            {/* Show answer for writing */}
            {isWriteType && answered && (
              <div className={`p-4 rounded-xl border-2 ${answers[currentQ.id]?.isCorrect ? 'border-green-400 bg-green-50' : 'border-red-400 bg-red-50'}`}>
                <div className="flex items-center gap-2 mb-1">
                  {answers[currentQ.id]?.isCorrect
                    ? <CheckCircle className="w-5 h-5 text-green-600" />
                    : <XCircle className="w-5 h-5 text-red-500" />
                  }
                  <span className="font-bold text-gray-800">
                    {answers[currentQ.id]?.isCorrect ? 'Correct!' : `Correct answer: ${currentQ.correct_answer}`}
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* Explanation */}
          {answered && currentQ.explanation_en && (
            <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 mb-4">
              <p className="text-sm text-amber-800">💡 {currentQ.explanation_en}</p>
            </div>
          )}

          {/* Next button */}
          {answered && (
            <button
              onClick={nextQuestion}
              className="w-full py-4 rounded-2xl font-bold text-white text-lg flex items-center justify-center gap-2 hover:opacity-90 transition-all"
              style={{ backgroundColor: config.color }}
            >
              {currentIdx < questions.length - 1 ? 'Next Question' : 'Finish Exam'}
              <ChevronRight className="w-5 h-5" />
            </button>
          )}

          {/* Question counter dots */}
          <div className="flex justify-center gap-1 mt-4 flex-wrap">
            {questions.map((_, i) => (
              <div
                key={i}
                className="w-2 h-2 rounded-full transition-all"
                style={{
                  backgroundColor: i === currentIdx
                    ? config.color
                    : answers[questions[i]?.id]
                      ? answers[questions[i].id].isCorrect ? '#16a34a' : '#dc2626'
                      : '#d1d5db'
                }}
              />
            ))}
          </div>
        </div>
      </div>
    );
  }
