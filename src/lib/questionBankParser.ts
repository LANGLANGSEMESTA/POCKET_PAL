export interface QuestionBankItem {
  id?: string;
  external_id?: string;
  main_category?: string;
  sub_topic?: string;
  difficulty?: string;
  question_zh?: string;
  question_py?: string;
  question_en?: string;
  options?: {
    A?: string;
    B?: string;
    C?: string;
    D?: string;
  };
  answer?: string;
  explanation_en?: string;
  typography_config?: Record<string, unknown>;
  subject?: string;
  category?: string;
  subcategory?: string;
  chinese_text?: string;
  pinyin_text?: string;
  english_text?: string;
  option_a_chinese?: string;
  option_b_chinese?: string;
  option_c_chinese?: string;
  option_d_chinese?: string;
  option_a_pinyin?: string;
  option_b_pinyin?: string;
  option_c_pinyin?: string;
  option_d_pinyin?: string;
  option_a_english?: string;
  option_b_english?: string;
  option_c_english?: string;
  option_d_english?: string;
  correct_answer?: string;
  explanation_chinese?: string;
  explanation_english?: string;
}

export interface ParseResult {
  success: boolean;
  items: QuestionBankItem[];
  errors: string[];
  fileName: string;
}

export class QuestionBankParser {
  static async parseFile(file: File): Promise<ParseResult> {
    const result: ParseResult = {
      success: false,
      items: [],
      errors: [],
      fileName: file.name
    };

    try {
      const text = await file.text();

      const extractedJSON = this.extractJSON(text);

      if (!extractedJSON) {
        result.errors.push(`No valid JSON array found in ${file.name}`);
        return result;
      }

      const parsed = JSON.parse(extractedJSON);

      if (Array.isArray(parsed)) {
        result.items = this.normalizeQuestions(parsed);
        result.success = true;
      } else {
        result.errors.push(`Expected array but got ${typeof parsed}`);
      }
    } catch (error) {
      result.errors.push(`Parse error in ${file.name}: ${error instanceof Error ? error.message : String(error)}`);
    }

    return result;
  }

  static extractJSON(text: string): string | null {
    const trimmed = text.trim();

    const firstBracket = trimmed.indexOf('[');
    const lastBracket = trimmed.lastIndexOf(']');

    if (firstBracket === -1 || lastBracket === -1 || firstBracket >= lastBracket) {
      return null;
    }

    return trimmed.substring(firstBracket, lastBracket + 1);
  }

  static normalizeQuestions(items: QuestionBankItem[]): QuestionBankItem[] {
    return items.map((item, index) => {
      const normalized: QuestionBankItem = {
        external_id: item.external_id || item.id || `AUTO-${Date.now()}-${index}`,
        main_category: item.main_category || item.subject || item.category || 'Uncategorized',
        sub_topic: item.sub_topic || item.subcategory || 'General',
        difficulty: this.normalizeDifficulty(item.difficulty),
        question_zh: item.question_zh || item.chinese_text || '',
        question_py: item.question_py || item.pinyin_text || '',
        question_en: item.question_en || item.english_text || '',
        answer: this.normalizeAnswer(item.answer || item.correct_answer),
        explanation_en: item.explanation_en || item.explanation_english || '',
        typography_config: item.typography_config || {},
      };

      if (item.options) {
        normalized.options = item.options;
      } else {
        normalized.options = {
          A: item.option_a_chinese || item.option_a_english || '',
          B: item.option_b_chinese || item.option_b_english || '',
          C: item.option_c_chinese || item.option_c_english || '',
          D: item.option_d_chinese || item.option_d_english || '',
        };
      }

      return normalized;
    });
  }

  static normalizeDifficulty(difficulty?: string): string {
    if (!difficulty) return 'Medium';

    const normalized = difficulty.toLowerCase();
    if (normalized.includes('easy') || normalized.includes('basic')) return 'Easy';
    if (normalized.includes('hard') || normalized.includes('difficult')) return 'Hard';
    if (normalized.includes('expert') || normalized.includes('advanced')) return 'Expert';

    return 'Medium';
  }

  static normalizeAnswer(answer?: string): string {
    if (!answer) return 'A';

    const upper = answer.toUpperCase().trim();
    if (['A', 'B', 'C', 'D'].includes(upper)) {
      return upper;
    }

    return 'A';
  }

  static async parseMultipleFiles(files: File[]): Promise<{
    masterBatch: QuestionBankItem[];
    results: ParseResult[];
    totalSuccess: number;
    totalErrors: number;
  }> {
    const results: ParseResult[] = [];
    const masterBatch: QuestionBankItem[] = [];
    let totalSuccess = 0;
    let totalErrors = 0;

    for (const file of files) {
      const result = await this.parseFile(file);
      results.push(result);

      if (result.success) {
        masterBatch.push(...result.items);
        totalSuccess += result.items.length;
      } else {
        totalErrors += result.errors.length;
      }
    }

    return {
      masterBatch,
      results,
      totalSuccess,
      totalErrors
    };
  }

  static validateLatex(text: string): { isValid: boolean; errors: string[] } {
    const errors: string[] = [];

    const latexPatterns = [
      /\\frac/g,
      /\\sqrt/g,
      /\\log/g,
      /\\sin/g,
      /\\cos/g,
      /\\tan/g,
      /\\\\/g,
    ];

    let hasLatex = false;
    for (const pattern of latexPatterns) {
      if (pattern.test(text)) {
        hasLatex = true;
        break;
      }
    }

    if (hasLatex) {
      const bracketCount = (text.match(/\{/g) || []).length;
      const closeBracketCount = (text.match(/\}/g) || []).length;

      if (bracketCount !== closeBracketCount) {
        errors.push(`Mismatched braces: ${bracketCount} opening, ${closeBracketCount} closing`);
      }
    }

    return {
      isValid: errors.length === 0,
      errors
    };
  }
}
