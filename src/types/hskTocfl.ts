export interface QuestionHskTocfl {
  id: string;
  exam_type: 'HSK' | 'TOCFL';
  level_hsk?: string | null;
  level_tocfl?: string | null;
  skill: 'listening' | 'reading' | 'writing' | 'speaking';
  question_text?: string | null;
  term_traditional?: string | null;
  pinyin?: string | null;
  audio_url?: string | null;
  options?: string[] | null;
  correct_answer?: string | null;
  explanation?: string | null;
  explanation_en?: string | null;
  created_at?: string;
}
