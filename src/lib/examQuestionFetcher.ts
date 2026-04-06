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
  options: {
    A: string;
    B: string;
    C: string;
    D: string;
  };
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

const DIFFICULTY_DISTRIBUTION: DifficultyDistribution = {
  Easy: 14,
  Medium: 24,
  Hard: 10,
};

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
// HELPER FUNCTIONS
// ============================================================

function calculateDifficultyDistributionForTopic(topicCount: number): DifficultyDistribution {
  const easyRatio = DIFFICULTY_DISTRIBUTION.Easy / TOTAL_QUESTIONS;
  const mediumRatio = DIFFICULTY_DISTRIBUTION.Medium / TOTAL_QUESTIONS;
  const hardRatio = DIFFICULTY_DISTRIBUTION.Hard / TOTAL_QUESTIONS;

  let easy = Math.round(topicCount * easyRatio);
  let medium = Math.round(topicCount * mediumRatio);
  let hard = Math.round(topicCount * hardRatio);

  // Fix rounding errors
  const total = easy + medium + hard;
  const diff = topicCount - total;
  if (diff > 0) medium += diff;
  else if (diff < 0) {
    if (medium >= Math.abs(diff)) medium += diff;
    else easy += diff;
  }

  return { Easy: Math.max(0, easy), Medium: Math.max(0, medium), Hard: Math.max(0, hard) };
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

  const { data, error } = await query.limit(count * 3);

  if (error) {
    console.error(`Error fetching questions for ${subject}/${topic}/${difficulty}:`, error);
    return [];
  }

  if (!data || data.length === 0) {
    console.warn(`No questions found for ${subject}/${topic}/${difficulty}. Needed: ${count}`);
    return [];
  }

  const shuffled = data.sort(() => Math.random() - 0.5);
  return shuffled.slice(0, count);
}

export async function getPreviouslySeenQuestionIds(
  userId: string,
  subject: string
): Promise<bigint[]> {
  const { data, error } = await supabase
    .from('user_answers')
    .select(`
      question_id,
      exam_sessions!inner(user_id)
    `)
    .eq('exam_sessions.user_id', userId);

  if (error || !data || data.length === 0) return [];

  const questionIds = data.map((answer: any) => answer.question_id).filter(Boolean);

  const { data: subjectQuestions } = await supabase
    .from('question_bank')
    .select('id')
    .eq('subject', subject)
    .in('id', questionIds);

  return (subjectQuestions || []).map((q: any) => q.id);
}

// ============================================================
// MAIN FETCH FUNCTION
// ============================================================

export async function fetchExamQuestions(
  userId: string,
  subject: string,
  maxQuestions?: number
): Promise<any[]> {
  const topicDistribution = TOPIC_DISTRIBUTIONS[subject];

  if (!topicDistribution) {
    throw new Error(`Invalid subject: ${subject}. Must be Mathematics, Chemistry, or Physics.`);
  }

  const totalNeeded = maxQuestions || TOTAL_QUESTIONS;
  const previouslySeenIds = await getPreviouslySeenQuestionIds(userId, subject);
  console.log(`User ${userId} has seen ${previouslySeenIds.length} ${subject} questions before`);

  const allQuestions: any[] = [];

  for (const { topic, count } of topicDistribution) {
    // Scale count proportionally to totalNeeded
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

  console.log(`Total questions fetched: ${allQuestions.length} out of ${totalNeeded} needed`);

  if (allQuestions.length === 0) {
    console.error('No questions fetched at all');
    return [];
  }

  const shuffled = allQuestions.sort(() => Math.random() - 0.5);
  return shuffled.slice(0, totalNeeded);
}

// ============================================================
// FORMAT QUESTION BY LANGUAGE MODE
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

  // CN mode (default) — trilingual stacked
  const questionParts: string[] = [];
  if (question.question_zh) questionParts.push(question.question_zh);
  if (question.question_py) questionParts.push(`(${question.question_py})`);
  if (question.question_en) questionParts.push(`\n${question.question_en}`);

  const formatOption = (zh: string, py: string | null, en: string | null) => {
    const parts: string[] = [zh];
    if (py) parts.push(`(${py})`);
    if (en) parts.push(`- ${en}`);
    return parts.join(' ');
  };

  const explanationParts: string[] = [];
  if (question.explanation_zh) explanationParts.push(question.explanation_zh);
  if (question.explanation_py) explanationParts.push(`\n(${question.explanation_py})`);
  if (question.explanation_en) explanationParts.push(`\n${question.explanation_en}`);

  return {
    questionText: questionParts.join('\n'),
    options: {
      A: formatOption(question.opt_a_zh, question.opt_a_py, question.opt_a_en),
      B: formatOption(question.opt_b_zh, question.opt_b_py, question.opt_b_en),
      C: formatOption(question.opt_c_zh, question.opt_c_py, question.opt_c_en),
      D: formatOption(question.opt_d_zh, question.opt_d_py, question.opt_d_en),
    },
    explanation: explanationParts.join('\n'),
  };
}

// ============================================================
// DECREMENT SESSIONS
// ============================================================

export async function decrementUserSessions(userId: string): Promise<void> {
  const { data: subscription, error: fetchError } = await supabase
    .from('user_subscriptions')
    .select('id, sessions_remaining')
    .eq('user_id', userId)
    .eq('status', 'active')
    .maybeSingle();

  if (fetchError) {
    console.error('Error fetching user subscription:', fetchError);
    return;
  }

  if (!subscription) {
    console.warn('No active subscription found for user — skipping decrement');
    return;
  }

  const newRemaining = (subscription.sessions_remaining || 1) - 1;
  const updateData: any = { sessions_remaining: newRemaining };
  if (newRemaining <= 0) updateData.status = 'expired';

  await supabase
    .from('user_subscriptions')
    .update(updateData)
    .eq('id', subscription.id);

  console.log(`Sessions decremented: ${subscription.sessions_remaining} -> ${newRemaining}`);
}

// ============================================================
// INCREMENT FREE QUESTIONS USED
// ============================================================

export async function incrementFreeQuestionsUsed(userId: string, count: number): Promise<void> {
  const { data: profile } = await supabase
    .from('profiles')
    .select('free_questions_used')
    .eq('id', userId)
    .single();

  if (!profile) return;

  const newCount = Math.min(FREE_TRIAL_QUESTIONS_LIMIT, (profile.free_questions_used || 0) + count);
  await supabase
    .from('profiles')
    .update({ free_questions_used: newCount })
    .eq('id', userId);
}

// ============================================================
// INITIALIZE EXAM
// ============================================================

export async function initializeExam(
  userId: string,
  subject: string,
  selectedLanguageMode?: LanguageMode
): Promise<ExamInitResult> {

  // 1. Check subscription
  const { data: subscription, error: subError } = await supabase
    .from('user_subscriptions')
    .select('*, subscription_packages(*)')
    .eq('user_id', userId)
    .eq('status', 'active')
    .maybeSingle();

  if (subError) throw new Error('Failed to fetch subscription');

  // 2. Check free trial if no subscription
  let isFreeTrialMode = false;
  if (!subscription) {
    const { data: profile } = await supabase
      .from('profiles')
      .select('free_questions_used')
      .eq('id', userId)
      .single();

    if (!profile || (profile.free_questions_used || 0) >= FREE_TRIAL_QUESTIONS_LIMIT) {
      throw new Error('No active subscription found. Please upgrade to continue.');
    }
    isFreeTrialMode = true;
  }

  // 3. Validate subscription (not free trial)
  if (!isFreeTrialMode && subscription) {
    if (subscription.sessions_remaining !== null && subscription.sessions_remaining <= 0) {
      throw new Error('No sessions remaining. Please contact admin.');
    }
    if (subscription.expires_at && new Date() > new Date(subscription.expires_at)) {
      await supabase.from('user_subscriptions').update({ status: 'expired' }).eq('id', subscription.id);
      throw new Error('Subscription has expired. Please contact admin to renew.');
    }
  }

  // 4. Determine language mode
  const userLanguageMode: LanguageMode = isFreeTrialMode ? 'CN' : (subscription?.language_mode || 'CN');
  let effectiveLanguageMode: LanguageMode = userLanguageMode;
  if (userLanguageMode === 'COMBO' && selectedLanguageMode) {
    if (selectedLanguageMode === 'CN' || selectedLanguageMode === 'EN') {
      effectiveLanguageMode = selectedLanguageMode;
    }
  }

  // 5. Fetch questions (10 for free trial, 48 for subscription)
  const questionsToFetch = isFreeTrialMode ? FREE_TRIAL_QUESTIONS : TOTAL_QUESTIONS;
  const questions = await fetchExamQuestions(userId, subject, questionsToFetch);

  if (questions.length === 0) {
    throw new Error('Failed to generate exam questions. Please try again.');
  }

  // 6. Create exam session
  const { data: session, error: sessionError } = await supabase
    .from('exam_sessions')
    .insert({
      user_id: userId,
      set_id: isFreeTrialMode ? null : subscription?.package_id,
      time_limit_minutes: isFreeTrialMode ? 20 : 60,
      total_questions: questions.length,
      completed: false,
    })
    .select()
    .single();

  if (sessionError || !session) throw new Error('Failed to create exam session');

  // 7. Decrement sessions (subscription only)
  if (!isFreeTrialMode) {
    await decrementUserSessions(userId);
  }

  return {
    questions: questions as ExamQuestion[],
    sessionId: session.id,
    languageMode: effectiveLanguageMode,
    isFreeTrialMode,
  };
}
