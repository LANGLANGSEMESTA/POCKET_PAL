import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error('Missing Supabase environment variables');
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export interface Database {
  public: {
    Tables: {
      user_profiles: {
        Row: {
          id: string;
          email: string;
          full_name: string | null;
          last_ip_address: string | null;
          created_at: string;
          updated_at: string;
        };
      };
      question_sets: {
        Row: {
          id: string;
          set_number: number;
          title: string;
          description: string | null;
          category: string;
          is_free: boolean;
          price_usd: number;
          price_idr: number;
          question_count: number;
          time_limit_minutes: number;
          difficulty_level: string;
          is_active: boolean;
          created_at: string;
        };
      };
      questions: {
        Row: {
          id: string;
          set_id: string;
          question_number: number;
          chinese_text: string;
          pinyin_text: string | null;
          english_text: string | null;
          option_a_chinese: string;
          option_a_english: string | null;
          option_b_chinese: string;
          option_b_english: string | null;
          option_c_chinese: string;
          option_c_english: string | null;
          option_d_chinese: string;
          option_d_english: string | null;
          correct_answer: string;
          explanation_chinese: string | null;
          explanation_english: string | null;
          category: string | null;
          difficulty: string;
          image_url: string | null;
          created_at: string;
        };
      };
      user_set_access: {
        Row: {
          id: string;
          user_id: string;
          set_id: string;
          has_access: boolean;
          purchased_at: string;
          payment_amount: number | null;
          payment_currency: string;
          payment_method: string | null;
        };
      };
      exam_sessions: {
        Row: {
          id: string;
          user_id: string;
          set_id: string;
          started_at: string;
          submitted_at: string | null;
          time_limit_minutes: number;
          tab_switch_count: number;
          was_auto_submitted: boolean;
          total_questions: number;
          correct_answers: number;
          score_percentage: number;
          predicted_csca_score: number | null;
          completed: boolean;
        };
      };
    };
  };
}
