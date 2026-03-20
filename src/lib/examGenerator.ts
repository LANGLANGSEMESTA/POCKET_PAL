import { supabase } from './supabase';

export interface ExamQuestion {
  question_number: number;
  id: string;
  chinese_text: string;
  pinyin_text?: string;
  english_text?: string;
  option_a_chinese: string;
  option_b_chinese: string;
  option_c_chinese: string;
  option_d_chinese: string;
  option_a_pinyin?: string;
  option_b_pinyin?: string;
  option_c_pinyin?: string;
  option_d_pinyin?: string;
  option_a_english?: string;
  option_b_english?: string;
  option_c_english?: string;
  option_d_english?: string;
  correct_answer: string;
  explanation_chinese?: string;
  explanation_english?: string;
  category: string;
  difficulty: string;
  image_url?: string;
}

export interface GeneratedExam {
  id: string;
  user_id: string;
  set_id: string;
  subject: string;
  exam_type: string;
  question_ids: string[];
  composition_snapshot: any;
  generated_at: string;
  is_completed: boolean;
  score?: number;
}

/**
 * Generate or retrieve a randomized exam for a user
 * @param userId - User ID
 * @param setId - Question set ID
 * @param subject - Subject (e.g., "Mathematics")
 * @param examType - Exam type (default: "Standard")
 * @returns Generated exam ID
 */
export async function generateOrGetExam(
  userId: string,
  setId: string,
  subject: string = 'Mathematics',
  examType: string = 'Standard'
): Promise<string | null> {
  try {
    // Check if exam already exists
    const { data: existingExam, error: checkError } = await supabase
      .from('generated_exams')
      .select('id')
      .eq('user_id', userId)
      .eq('set_id', setId)
      .maybeSingle();

    if (checkError) throw checkError;

    if (existingExam) {
      console.log('Exam already exists:', existingExam.id);
      return existingExam.id;
    }

    // Generate new exam using database function
    const { data, error } = await supabase.rpc('generate_random_exam', {
      p_user_id: userId,
      p_set_id: setId,
      p_subject: subject,
      p_exam_type: examType,
    });

    if (error) throw error;

    console.log('Generated new exam:', data);
    return data;
  } catch (error) {
    console.error('Error generating exam:', error);
    return null;
  }
}

/**
 * Get questions for a generated exam
 * @param examId - Generated exam ID
 * @returns Array of questions
 */
export async function getExamQuestions(examId: string): Promise<ExamQuestion[]> {
  try {
    const { data, error } = await supabase.rpc('get_exam_questions', {
      p_exam_id: examId,
    });

    if (error) throw error;

    return data || [];
  } catch (error) {
    console.error('Error fetching exam questions:', error);
    return [];
  }
}

/**
 * Get exam details
 * @param examId - Generated exam ID
 * @returns Exam details
 */
export async function getExamDetails(examId: string): Promise<GeneratedExam | null> {
  try {
    const { data, error } = await supabase
      .from('generated_exams')
      .select('*')
      .eq('id', examId)
      .maybeSingle();

    if (error) throw error;

    return data;
  } catch (error) {
    console.error('Error fetching exam details:', error);
    return null;
  }
}

/**
 * Update exam completion status
 * @param examId - Generated exam ID
 * @param score - Final score
 */
export async function completeExam(examId: string, score: number): Promise<boolean> {
  try {
    const { error } = await supabase
      .from('generated_exams')
      .update({
        is_completed: true,
        score: score,
        completed_at: new Date().toISOString(),
      })
      .eq('id', examId);

    if (error) throw error;

    return true;
  } catch (error) {
    console.error('Error completing exam:', error);
    return false;
  }
}

/**
 * Check if question bank has sufficient questions for exam generation
 * @param subject - Subject name
 * @param examType - Exam type
 * @returns Object with availability status and details
 */
export async function checkQuestionBankAvailability(
  subject: string = 'Mathematics',
  examType: string = 'Standard'
): Promise<{
  available: boolean;
  details: {
    required: Record<string, number>;
    actual: Record<string, number>;
    missing: Record<string, number>;
  };
}> {
  try {
    // Get composition rules
    const { data: rules, error: rulesError } = await supabase
      .from('exam_composition_rules')
      .select('composition_rules')
      .eq('subject', subject)
      .eq('exam_type', examType)
      .eq('is_active', true)
      .maybeSingle();

    if (rulesError) throw rulesError;

    if (!rules) {
      return {
        available: false,
        details: { required: {}, actual: {}, missing: {} },
      };
    }

    const compositionRules = rules.composition_rules as Record<
      string,
      { count: number; difficulty_mix: Record<string, number> }
    >;

    const required: Record<string, number> = {};
    const actual: Record<string, number> = {};
    const missing: Record<string, number> = {};

    // Check each category
    for (const [category, config] of Object.entries(compositionRules)) {
      required[category] = config.count;

      // Count available questions in this category
      const { count, error: countError } = await supabase
        .from('question_bank')
        .select('*', { count: 'exact', head: true })
        .eq('subject', subject)
        .eq('category', category)
        .eq('is_active', true);

      if (countError) throw countError;

      actual[category] = count || 0;
      missing[category] = Math.max(0, required[category] - (count || 0));
    }

    const available = Object.values(missing).every((m) => m === 0);

    return { available, details: { required, actual, missing } };
  } catch (error) {
    console.error('Error checking question bank availability:', error);
    return {
      available: false,
      details: { required: {}, actual: {}, missing: {} },
    };
  }
}

/**
 * Get question bank statistics
 * @returns Statistics object
 */
export async function getQuestionBankStats(): Promise<{
  total: number;
  bySubject: Record<string, number>;
  byCategory: Record<string, number>;
  byDifficulty: Record<string, number>;
}> {
  try {
    const { data, error } = await supabase
      .from('question_bank')
      .select('subject, category, difficulty')
      .eq('is_active', true);

    if (error) throw error;

    const stats = {
      total: data?.length || 0,
      bySubject: {} as Record<string, number>,
      byCategory: {} as Record<string, number>,
      byDifficulty: {} as Record<string, number>,
    };

    data?.forEach((q) => {
      stats.bySubject[q.subject] = (stats.bySubject[q.subject] || 0) + 1;
      stats.byCategory[q.category] = (stats.byCategory[q.category] || 0) + 1;
      stats.byDifficulty[q.difficulty] = (stats.byDifficulty[q.difficulty] || 0) + 1;
    });

    return stats;
  } catch (error) {
    console.error('Error fetching question bank stats:', error);
    return {
      total: 0,
      bySubject: {},
      byCategory: {},
      byDifficulty: {},
    };
  }
}
