import { supabase } from './supabase';

interface TopicDistribution {
  topic: string;
  count: number;
}

interface DifficultyDistribution {
  Easy: number;
  Medium: number;
  Hard: number;
}

const TOTAL_QUESTIONS = 48;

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

export async function getPreviouslySeenQuestionIds(
  userId: string,
  subject: string
): Promise<bigint[]> {
  const { data, error } = await supabase
    .from('user_answers')
    .select(`
      question_id,
      exam_sessions!inner(
        user_id,
        set_id
      )
    `)
    .eq('exam_sessions.user_id', userId);

  if (error) {
    console.error('Error fetching previously seen questions:', error);
    return [];
  }

  if (!data || data.length === 0) {
    return [];
  }

  const questionIds = data
    .map((answer: any) => answer.question_id)
    .filter(Boolean);

  const { data: subjectQuestions } = await supabase
    .from('question_bank')
    .select('id')
    .eq('subject', subject)
    .in('id', questionIds);

  return (subjectQuestions || []).map((q: any) => q.id);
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
    console.warn(
      `No questions found for ${subject}/${topic}/${difficulty}. Needed: ${count}, Found: 0`
    );
    return [];
  }

  const shuffled = data.sort(() => Math.random() - 0.5);
  return shuffled.slice(0, count);
}

function calculateDifficultyDistributionForTopic(topicCount: number): {
  Easy: number;
  Medium: number;
  Hard: number;
} {
  const easyRatio = DIFFICULTY_DISTRIBUTION.Easy / TOTAL_QUESTIONS;
  const mediumRatio = DIFFICULTY_DISTRIBUTION.Medium / TOTAL_QUESTIONS;
  const hardRatio = DIFFICULTY_DISTRIBUTION.Hard / TOTAL_QUESTIONS;

  let easy = Math.round(topicCount * easyRatio);
  let medium = Math.round(topicCount * mediumRatio);
  let hard = Math.round(topicCount * hardRatio);

  const total = easy + medium + hard;
  const diff = topicCount - total;

  if (diff > 0) {
    medium += diff;
  } else if (diff < 0) {
    if (medium >= Math.abs(diff)) {
      medium += diff;
    } else {
      easy += diff;
    }
  }

  return { Easy: easy, Medium: medium, Hard: hard };
}

export async function fetchExamQuestions(
  userId: string,
  subject: string
): Promise<any[]> {
  const topicDistribution = TOPIC_DISTRIBUTIONS[subject];

  if (!topicDistribution) {
    throw new Error(`Invalid subject: ${subject}. Must be Mathematics, Chemistry, or Physics.`);
  }

  const previouslySeenIds = await getPreviouslySeenQuestionIds(userId, subject);
  console.log(`User ${userId} has seen ${previouslySeenIds.length} ${subject} questions before`);

  const allQuestions: any[] = [];

  for (const { topic, count } of topicDistribution) {
    const difficultyDist = calculateDifficultyDistributionForTopic(count);

    console.log(`Fetching ${topic}: Easy=${difficultyDist.Easy}, Medium=${difficultyDist.Medium}, Hard=${difficultyDist.Hard}`);

    for (const [difficulty, diffCount] of Object.entries(difficultyDist)) {
      if (diffCount === 0) continue;

      const questions = await fetchQuestionsByTopicAndDifficulty(
        subject,
        topic,
        difficulty,
        diffCount,
        previouslySeenIds
      );

      allQuestions.push(...questions);
    }
  }

  console.log(`Total questions fetched: ${allQuestions.length} out of ${TOTAL_QUESTIONS} needed`);

  if (allQuestions.length < TOTAL_QUESTIONS) {
    console.warn(
      `Warning: Could only fetch ${allQuestions.length} questions out of ${TOTAL_QUESTIONS} needed. May need more questions in database or user has exhausted available questions.`
    );
  }

  const shuffled = allQuestions.sort(() => Math.random() - 0.5);

  return shuffled.slice(0, TOTAL_QUESTIONS);
}

export async function decrementUserSessions(userId: string): Promise<void> {
  const { data: subscription, error: fetchError } = await supabase
    .from('user_subscriptions')
    .select('id, sets_remaining')
    .eq('user_id', userId)
    .eq('status', 'active')
    .maybeSingle();

  if (fetchError) {
    console.error('Error fetching user subscription:', fetchError);
    throw new Error('Failed to fetch user subscription');
  }

  if (!subscription) {
    console.warn('No active subscription found for user');
    return;
  }

  const newSetsRemaining = (subscription.sets_remaining || 1) - 1;

  const updateData: any = {
    sets_remaining: newSetsRemaining,
  };

  if (newSetsRemaining <= 0) {
    updateData.status = 'expired';
  }

  const { error: updateError } = await supabase
    .from('user_subscriptions')
    .update(updateData)
    .eq('id', subscription.id);

  if (updateError) {
    console.error('Error updating user subscription:', updateError);
    throw new Error('Failed to update user subscription');
  }

  console.log(`User ${userId} sessions decremented: ${subscription.sets_remaining} -> ${newSetsRemaining}`);
}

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

export async function initializeExam(
  userId: string,
  subject: string
): Promise<{ questions: ExamQuestion[]; sessionId: string }> {
  const { data: subscription, error: subError } = await supabase
    .from('user_subscriptions')
    .select('*, subscription_packages(*)')
    .eq('user_id', userId)
    .eq('status', 'active')
    .maybeSingle();

  if (subError) {
    throw new Error('Failed to fetch subscription');
  }

  if (!subscription) {
    throw new Error('No active subscription found');
  }

  if (subscription.sets_remaining !== null && subscription.sets_remaining <= 0) {
    throw new Error('No sessions remaining');
  }

  if (subscription.expires_at) {
    const expiryDate = new Date(subscription.expires_at);
    if (new Date() > expiryDate) {
      await supabase
        .from('user_subscriptions')
        .update({ status: 'expired' })
        .eq('id', subscription.id);
      throw new Error('Subscription has expired');
    }
  }

  const questions = await fetchExamQuestions(userId, subject);

  if (questions.length === 0) {
    throw new Error('Failed to generate exam questions');
  }

  const { data: session, error: sessionError } = await supabase
    .from('exam_sessions')
    .insert({
      user_id: userId,
      set_id: subscription.package_id,
      time_limit_minutes: 60,
      total_questions: questions.length,
      completed: false,
    })
    .select()
    .single();

  if (sessionError || !session) {
    throw new Error('Failed to create exam session');
  }

  await decrementUserSessions(userId);

  return {
    questions: questions as ExamQuestion[],
    sessionId: session.id,
  };
}
