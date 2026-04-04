import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import { ShareableResultCard } from './ShareableResultCard';
import { AlertCircle, ArrowRight } from 'lucide-react';

interface PublicResultPageProps {
  shareToken: string;
  onNavigateToRegister?: () => void;
}

interface SessionData {
  user_id: string;
  score_percentage: number;
  predicted_csca_score: number;
  submitted_at: string;
  total_questions: number;
  correct_answers: number;
}

interface UserProfile {
  full_name: string;
}

interface BreakdownData {
  Easy: { correct: number; total: number };
  Medium: { correct: number; total: number };
  Hard: { correct: number; total: number };
}

export function PublicResultPage({ shareToken, onNavigateToRegister }: PublicResultPageProps) {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string>('');
  const [sessionData, setSessionData] = useState<SessionData | null>(null);
  const [userName, setUserName] = useState('CSCA Student');
  const [subject, setSubject] = useState<'Mathematics' | 'Chemistry' | 'Physics'>('Mathematics');
  const [breakdown, setBreakdown] = useState<BreakdownData>({
    Easy: { correct: 0, total: 0 },
    Medium: { correct: 0, total: 0 },
    Hard: { correct: 0, total: 0 },
  });

  useEffect(() => {
    loadPublicResult();
  }, [shareToken]);

  const loadPublicResult = async () => {
    try {
      setLoading(true);
      setError('');

      const { data: session, error: sessionError } = await supabase
        .from('exam_sessions')
        .select('user_id, score_percentage, predicted_csca_score, submitted_at, total_questions, correct_answers')
        .eq('share_token', shareToken)
        .maybeSingle();

      if (sessionError || !session) {
        throw new Error('Result not found');
      }

      const { data: profile } = await supabase
        .from('user_profiles')
        .select('full_name')
        .eq('id', session.user_id)
        .maybeSingle();

      const { data: answers } = await supabase
        .from('user_answers')
        .select('question_id, is_correct')
        .eq('session_id', shareToken);

      if (answers && answers.length > 0) {
        const questionIds = answers.map((a: any) => a.question_id);

        const { data: questions } = await supabase
          .from('question_bank')
          .select('id, difficulty, subject')
          .in('id', questionIds);

        if (questions && questions.length > 0) {
          const firstQuestion = questions[0];
          setSubject(firstQuestion.subject as 'Mathematics' | 'Chemistry' | 'Physics');

          const breakdownData: BreakdownData = {
            Easy: { correct: 0, total: 0 },
            Medium: { correct: 0, total: 0 },
            Hard: { correct: 0, total: 0 },
          };

          questions.forEach((q: any) => {
            const answer = answers.find((a: any) => a.question_id === q.id);
            const difficulty = q.difficulty as 'Easy' | 'Medium' | 'Hard';

            if (breakdownData[difficulty]) {
              breakdownData[difficulty].total += 1;
              if (answer?.is_correct) {
                breakdownData[difficulty].correct += 1;
              }
            }
          });

          setBreakdown(breakdownData);
        }
      }

      setSessionData(session as SessionData);
      setUserName(profile?.full_name || 'CSCA Student');
      setLoading(false);
    } catch (err: any) {
      console.error('Error loading public result:', err);
      setError(err.message || 'Failed to load result');
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-cyan-50 flex items-center justify-center">
        <div className="text-blue-900 text-xl">Loading result...</div>
      </div>
    );
  }

  if (error || !sessionData) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-red-50 to-orange-50 flex items-center justify-center p-4">
        <div className="text-center bg-white p-8 rounded-lg shadow-xl max-w-md">
          <AlertCircle className="w-16 h-16 text-red-600 mx-auto mb-4" />
          <h2 className="text-2xl font-bold text-red-900 mb-2">Result Not Found</h2>
          <p className="text-red-700 mb-6">
            {error || 'This result may have been deleted or the link is invalid.'}
          </p>
          <button
            onClick={onNavigateToRegister}
            className="px-6 py-3 bg-blue-600 text-white rounded-lg font-semibold hover:bg-blue-700"
          >
            Test Kemampuan Kamu → Daftar Gratis
          </button>
        </div>
      </div>
    );
  }

  const testDate = new Date(sessionData.submitted_at).toLocaleDateString('id-ID', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-cyan-50 py-12 px-4">
      <div className="max-w-4xl mx-auto">
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-gray-900 mb-2">CSCA Mock Test Result</h1>
          <p className="text-gray-600">Shared publicly via CSCA Gateway</p>
        </div>

        <ShareableResultCard
          userName={userName}
          subject={subject}
          score={sessionData.score_percentage}
          predictedScore={sessionData.predicted_csca_score}
          easyCorrect={breakdown.Easy.correct}
          easyTotal={breakdown.Easy.total}
          mediumCorrect={breakdown.Medium.correct}
          mediumTotal={breakdown.Medium.total}
          hardCorrect={breakdown.Hard.correct}
          hardTotal={breakdown.Hard.total}
          shareToken={shareToken}
          testDate={testDate}
        />

        <div className="mt-12 bg-gradient-to-r from-blue-600 to-indigo-600 rounded-2xl shadow-xl p-8 text-white text-center">
          <h2 className="text-3xl font-bold mb-4">Siap Test Kemampuan Kamu?</h2>
          <p className="text-xl mb-6 opacity-90">
            Daftar gratis sekarang dan dapatkan akses ke ribuan soal latihan CSCA!
          </p>
          <button
            onClick={onNavigateToRegister}
            className="inline-flex items-center gap-2 px-8 py-4 bg-white text-blue-600 rounded-lg font-bold text-lg hover:bg-blue-50 transition-colors shadow-lg"
          >
            Mulai Sekarang - Gratis
            <ArrowRight className="w-6 h-6" />
          </button>
          <p className="text-sm mt-4 opacity-75">
            ✓ Practice Mode Gratis ✓ Feedback Instant ✓ Ribuan Soal
          </p>
        </div>

        <div className="mt-8 text-center">
          <p className="text-gray-600">
            Powered by <span className="font-bold text-blue-600">CSCA Gateway</span>
          </p>
          <p className="text-sm text-gray-500 mt-1">cscagateway.com</p>
        </div>
      </div>
    </div>
  );
}
