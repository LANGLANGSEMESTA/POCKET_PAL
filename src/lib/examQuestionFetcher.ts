import { supabase } from './supabase';

// ============================================================
// TYPES & INTERFACES
// ============================================================

export type LanguageMode = 'CN' | 'EN' | 'COMBO';

export interface ExamQuestion {
  id: bigint;
  subject: string;
  topic: string;
  difficulty: string;
  question_zh: string;
  question_py: string | null;
  question_en: string | null;
  opt_a_zh: string;
  opt_a_py: string | null;
  opt_a_en: string | null;
  opt_b_zh: string;
  opt_b_py: string | null;
  opt_b_en: string | null;
  opt_c_zh: string;
  opt_c_py: string | null;
  opt_c_en: string | null;
  opt_d_zh: string;
  opt_d_py: string | null;
  opt_d_en: string | null;
  answer: string;
  explanation_zh: string | null;
  explanation_py: string | null;
  explanation_en: string | null;
  image_url?: string | null;
}

export interface ExamInitResult {
  questions: ExamQuestion[];
  sessionId: string;
  languageMode: LanguageMode;
  isFreeTrialMode: boolean;
}

export interface FormattedQuestion {
  questionText: string;
  options: { A: string; B: string; C: string; D: string };
  explanation: string;
}

interface TopicDistribution {
  topic: string;
  count: number;
}

interface DifficultyDistribution {
  Easy: number;
  Medium: number;
  Hard: number;
}

// ============================================================
// CONSTANTS
// ============================================================

const TOTAL_QUESTIONS = 48;
const FREE_TRIAL_QUESTIONS = 10;
const FREE_TRIAL_QUESTIONS_LIMIT = 10;

const DIFFICULTY_DISTRIBUTION: DifficultyDistribution = { Easy: 14, Medium: 24, Hard: 10 };

const TOPIC_DISTRIBUTIONS: Record<string, TopicDistribution[]> = {
  Mathematics: [
    { topic: 'Functions', count: 17 },
    { topic: 'Geometry and Algebra', count: 14 },
    { topic: 'Sets and Inequalities', count: 12 },
    { topic: 'Probability and Statistics', count: 5 },
  ],
  Chemistry: [
    { topic: 'Properties and Reactions', count: 17 },
    { topic: 'Chemical Theories and Laws', count: 12 },
    { topic: 'Basic Chemical Concepts and Calculations', count: 12 },
    { topic: 'Chemical Experiments and Applications', count: 7 },
  ],
  Physics: [
    { topic: 'Mechanics', count: 17 },
    { topic: 'Electromagnetism', count: 12 },
    { topic: 'Thermodynamics', count: 7 },
    { topic: 'Optics', count: 7 },
    { topic: 'Modern Physics', count: 5 },
  ],
};

// ============================================================
// HELPERS
// ============================================================

function calculateDifficultyDistributionForTopic(topicCount: number): DifficultyDistribution {
  const easyRatio = DIFFICULTY_DISTRIBUTION.Easy / TOTAL_QUESTIONS;
  const mediumRatio = DIFFICULTY_DISTRIBUTION.Medium / TOTAL_QUESTIONS;
  const hardRatio = DIFFICULTY_DISTRIBUTION.Hard / TOTAL_QUESTIONS;

  let easy = Math.round(topicCount * easyRatio);
  let medium = Math.round(topicCount * mediumRatio);
  let hard = Math.round(topicCount * hardRatio);

  const total = easy + medium + hard;
  const diff = topicCount - total;
  if (diff > 0) medium += diff;
  else if (diff < 0) {
    if (medium >= Math.abs(diff)) medium += diff;
    else easy += diff;
  }

  return { Easy: Math.max(0, easy), Medium: Math.max(0, medium), Hard: Math.max(0, hard) };
}

// Deduplicate questions by pattern (first 15 chars of question_zh)
function deduplicateByPattern(questions: any[]): any[] {
  const seenPatterns = new Set<string>();
  return questions.filter((q) => {
    const pattern = (q.question_zh || '').substring(0, 15);
    if (seenPatterns.has(pattern)) return false;
    seenPatterns.add(pattern);
    return true;
  });
}

async function fetchQuestionsByTopicAndDifficulty(
  subject: string,
  topic: string,
  difficulty: string,
  count: number,
  excludeIds: bigint[]
): Promise<any[]> {
  let query = supabase
    .from('question_bank')
    .select('*')
    .eq('subject', subject)
    .eq('topic', topic)
    .eq('difficulty', difficulty)
    .eq('is_active', true);

  if (excludeIds.length > 0) {
    query = query.not('id', 'in', `(${excludeIds.join(',')})`);
  }

  // Fetch more to allow dedup filtering
  const { data, error } = await query.limit(count * 5);

  if (error) {
    console.error(`Error fetching ${subject}/${topic}/${difficulty}:`, error);
    return [];
  }

  if (!data || data.length === 0) {
    console.warn(`No questions for ${subject}/${topic}/${difficulty}. Needed: ${count}`);
    return [];
  }

  // Shuffle then deduplicate by pattern
  const shuffled = data.sort(() => Math.random() - 0.5);
  const deduped = deduplicateByPattern(shuffled);
  return deduped.slice(0, count);
}

export async function getPreviouslySeenQuestionIds(userId: string, subject: string): Promise<bigint[]> {
  const { data, error } = await supabase
    .from('user_answers')
    .select('question_id, exam_sessions!inner(user_id)')
    .eq('exam_sessions.user_id', userId);

  if (error || !data || data.length === 0) return [];

  const questionIds = data.map((a: any) => a.question_id).filter(Boolean);
  if (questionIds.length === 0) return [];

  const { data: subjectQuestions } = await supabase
    .from('question_bank')
    .select('id')
    .eq('subject', subject)
    .in('id', questionIds);

  return (subjectQuestions || []).map((q: any) => q.id);
}

// ============================================================
// CORE ACTIONS (FETCH, SUBMIT, DECREMENT)
// ============================================================

export async function fetchExamQuestions(
  userId: string,
  subject: string,
  maxQuestions?: number
): Promise<any[]> {
  const topicDistribution = TOPIC_DISTRIBUTIONS[subject];
  if (!topicDistribution) throw new Error(`Invalid subject: ${subject}`);

  const totalNeeded = maxQuestions || TOTAL_QUESTIONS;
  const previouslySeenIds = await getPreviouslySeenQuestionIds(userId, subject);
  
  const allQuestions: any[] = [];

  for (const { topic, count } of topicDistribution) {
    const adjustedCount = Math.max(1, Math.round((count / TOTAL_QUESTIONS) * totalNeeded));
    const difficultyDist = calculateDifficultyDistributionForTopic(adjustedCount);

    for (const [difficulty, diffCount] of Object.entries(difficultyDist)) {
      if (diffCount === 0) continue;
      const questions = await fetchQuestionsByTopicAndDifficulty(
        subject, topic, difficulty, diffCount, previouslySeenIds
      );
      allQuestions.push(...questions);
    }
  }

  if (allQuestions.length === 0) return [];

  // Final dedup across all topics to ensure no pattern repeats in entire exam
  const finalDeduped = deduplicateByPattern(allQuestions.sort(() => Math.random() - 0.5));
  return finalDeduped.slice(0, totalNeeded);
}

/**
 * FUNGSI KRUSIAL: Menyimpan hasil ujian dan detail jawaban agar report bisa muncul.
 */
export async function submitExam(
  sessionId: string,
  userId: string,
  answers: Record<string, string>,
  questions: ExamQuestion[]
): Promise<void> {
  let correctCount = 0;
  
  const answerRows = questions.map((q) => {
    const isCorrect = answers[q.id.toString()] === q.answer;
    if (isCorrect) correctCount++;
    
    return {
      session_id: sessionId,
      question_id: q.id,
      selected_option: answers[q.id.toString()] || null,
      is_correct: isCorrect
    };
  });

  const totalQuestions = questions.length;
  const scorePercentage = (correctCount / totalQuestions) * 100;

  const { error: answersError } = await supabase
    .from('user_answers')
    .insert(answerRows);

  if (answersError) throw new Error('Gagal menyimpan detail jawaban per soal.');

  const { error: sessionError } = await supabase
    .from('exam_sessions')
    .update({
      submitted_at: new Date().toISOString(),
      correct_answers: correctCount,
      score_percentage: scorePercentage,
      completed: true
    })
    .eq('id', sessionId);

  if (sessionError) throw new Error('Gagal memperbarui status sesi ujian.');
}

export async function decrementUserSessions(userId: string): Promise<void> {
  const { data: subscription } = await supabase
    .from('user_subscriptions')
    .select('id, sets_remaining')
    .eq('user_id', userId)
    .eq('status', 'active')
    .maybeSingle();

  if (!subscription) return;

  const newRemaining = (subscription.sets_remaining || 1) - 1;
  const updateData: any = { sets_remaining: newRemaining };
  if (newRemaining <= 0) updateData.status = 'expired';

  await supabase.from('user_subscriptions').update(updateData).eq('id', subscription.id);
}

export async function incrementFreeQuestionsUsed(userId: string, count: number): Promise<void> {
  const { data: profile } = await supabase
    .from('profiles')
    .select('free_questions_used')
    .eq('id', userId)
    .maybeSingle();

  if (!profile) return;

  const newCount = Math.min(FREE_TRIAL_QUESTIONS_LIMIT, (profile.free_questions_used || 0) + count);
  await supabase.from('profiles').update({ free_questions_used: newCount }).eq('id', userId);
}

// ============================================================
// FORMATTING & INITIALIZATION
// ============================================================

export function formatQuestionByLanguageMode(
  question: ExamQuestion,
  mode: LanguageMode
): FormattedQuestion {
  if (mode === 'EN') {
    return {
      questionText: question.question_en || question.question_zh,
      options: {
        A: question.opt_a_en || question.opt_a_zh,
        B: question.opt_b_en || question.opt_b_zh,
        C: question.opt_c_en || question.opt_c_zh,
        D: question.opt_d_en || question.opt_d_zh,
      },
      explanation: question.explanation_en || question.explanation_zh || '',
    };
  }

  const qParts: string[] = [];
  if (question.question_zh) qParts.push(question.question_zh);
  if (question.question_py) qParts.push(`(${question.question_py})`);
  if (question.question_en) qParts.push(`\n${question.question_en}`);

  const fmtOpt = (zh: string, py: string | null, en: string | null) => {
    const parts = [zh];
    if (py && py.trim() !== zh.trim()) parts.push(`(${py})`);
    if (en && en.trim() !== zh.trim()) parts.push(`- ${en}`);
    return parts.join(' ');
  };

  const eParts: string[] = [];
  if (question.explanation_zh) eParts.push(question.explanation_zh);
  if (question.explanation_py) eParts.push(`\n(${question.explanation_py})`);
  if (question.explanation_en) eParts.push(`\n${question.explanation_en}`);

  return {
    questionText: qParts.join('\n'),
    options: {
      A: fmtOpt(question.opt_a_zh, question.opt_a_py, question.opt_a_en),
      B: fmtOpt(question.opt_b_zh, question.opt_b_py, question.opt_b_en),
      C: fmtOpt(question.opt_c_zh, question.opt_c_py, question.opt_c_en),
      D: fmtOpt(question.opt_d_zh, question.opt_d_py, question.opt_d_en),
    },
    explanation: eParts.join('\n'),
  };
}

export async function initializeExam(
  userId: string,
  subject: string,
  selectedLanguageMode?: LanguageMode
): Promise<ExamInitResult> {
  const { data: subscription } = await supabase
    .from('user_subscriptions')
    .select('id, status, expires_at, sets_remaining, language_mode')
    .eq('user_id', userId)
    .eq('status', 'active')
    .maybeSingle();

  let isFreeTrialMode = false;
  let isAdmin = false;

  if (!subscription) {
    const { data: profile } = await supabase.from('profiles').select('free_questions_used, role').eq('id', userId).maybeSingle();
    if (profile?.role === 'admin') isAdmin = true;
    else {
      if (!profile || (profile.free_questions_used || 0) >= FREE_TRIAL_QUESTIONS_LIMIT) {
        throw new Error('No active subscription found. Please upgrade to continue.');
      }
      isFreeTrialMode = true;
    }
  }

  if (!isFreeTrialMode && !isAdmin && subscription) {
    if (subscription.sets_remaining !== null && subscription.sets_remaining <= 0) throw new Error('No sessions remaining.');
    if (subscription.expires_at && new Date() > new Date(subscription.expires_at)) throw new Error('Subscription expired.');
  }

  const baseLanguageMode: LanguageMode = isFreeTrialMode || isAdmin ? 'CN' : (subscription?.language_mode || 'CN');
  let effectiveLanguageMode: LanguageMode = baseLanguageMode;
  if (baseLanguageMode === 'COMBO' && selectedLanguageMode) effectiveLanguageMode = selectedLanguageMode;

  const questionsToFetch = isFreeTrialMode ? FREE_TRIAL_QUESTIONS : TOTAL_QUESTIONS;
  const questions = await fetchExamQuestions(userId, subject, questionsToFetch);

  const { data: session, error: sessionError } = await supabase
    .from('exam_sessions')
    .insert({
      user_id: userId,
      subject,
      time_limit_minutes: isFreeTrialMode ? 20 : 60,
      total_questions: questions.length,
      completed: false,
    })
    .select().single();

  if (sessionError) throw new Error('Failed to create session');

  if (!isFreeTrialMode && !isAdmin) await decrementUserSessions(userId);

  return {
    questions: questions as ExamQuestion[],
    sessionId: session.id,
    languageMode: effectiveLanguageMode,
    isFreeTrialMode,
  };
}
