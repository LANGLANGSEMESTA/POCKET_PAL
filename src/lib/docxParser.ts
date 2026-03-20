import mammoth from 'mammoth';

interface ParsedQuestion {
  question_number: number;
  chinese_text: string;
  option_a_chinese: string;
  option_b_chinese: string;
  option_c_chinese: string;
  option_d_chinese: string;
  option_e_chinese?: string;
  correct_answer: string;
  difficulty?: string;
  category?: string;
}

export async function parseDocxQuestions(file: File): Promise<ParsedQuestion[]> {
  const arrayBuffer = await file.arrayBuffer();
  const result = await mammoth.extractRawText({ arrayBuffer });
  const text = result.value;

  const lines = text.split('\n').map(line => line.trim()).filter(line => line);
  const questions: ParsedQuestion[] = [];

  let currentQuestion: Partial<ParsedQuestion> = {};
  let questionText = '';
  let currentOption: string | null = null;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];

    const questionMatch = line.match(/^(\d+)\.\s*(.+)/);
    if (questionMatch && !line.match(/^[A-E]\./)) {
      if (currentQuestion.question_number) {
        if (questionText) {
          currentQuestion.chinese_text = questionText.trim();
        }
        if (isQuestionComplete(currentQuestion)) {
          questions.push(currentQuestion as ParsedQuestion);
        }
      }

      currentQuestion = {
        question_number: parseInt(questionMatch[1]),
      };
      questionText = questionMatch[2];
      currentOption = null;
      continue;
    }

    const optionMatch = line.match(/^([A-E])\.\s*(.+)/);
    if (optionMatch) {
      if (questionText && !currentQuestion.chinese_text) {
        currentQuestion.chinese_text = questionText.trim();
        questionText = '';
      }

      const option = optionMatch[1];
      const optionText = optionMatch[2];
      currentOption = option;

      switch(option) {
        case 'A':
          currentQuestion.option_a_chinese = optionText;
          break;
        case 'B':
          currentQuestion.option_b_chinese = optionText;
          break;
        case 'C':
          currentQuestion.option_c_chinese = optionText;
          break;
        case 'D':
          currentQuestion.option_d_chinese = optionText;
          break;
        case 'E':
          currentQuestion.option_e_chinese = optionText;
          break;
      }
      continue;
    }

    const answerMatch = line.match(/^(?:Jawaban|Answer|Ans|答案|正确答案)[:：\s]*([A-E])/i);
    if (answerMatch) {
      currentQuestion.correct_answer = answerMatch[1].toUpperCase();
      currentOption = null;
      continue;
    }

    const categoryMatch = line.match(/^(?:Kategori|Category|类别|Topik)[:：\s]*(.+)/i);
    if (categoryMatch) {
      currentQuestion.category = categoryMatch[1].trim();
      currentOption = null;
      continue;
    }

    const difficultyMatch = line.match(/^(?:Tingkat|Difficulty|难度|Level)[:：\s]*(.+)/i);
    if (difficultyMatch) {
      currentQuestion.difficulty = difficultyMatch[1].trim();
      currentOption = null;
      continue;
    }

    if (line && !line.match(/^\d+\./)) {
      if (currentOption) {
        const optionKey = `option_${currentOption.toLowerCase()}_chinese` as keyof ParsedQuestion;
        if (currentQuestion[optionKey]) {
          currentQuestion[optionKey] = `${currentQuestion[optionKey]} ${line}`;
        }
      } else if (!currentQuestion.chinese_text) {
        questionText += ' ' + line;
      }
    }
  }

  if (currentQuestion.question_number) {
    if (questionText) {
      currentQuestion.chinese_text = questionText.trim();
    }
    if (isQuestionComplete(currentQuestion)) {
      questions.push(currentQuestion as ParsedQuestion);
    }
  }

  return questions;
}

function isQuestionComplete(question: Partial<ParsedQuestion>): boolean {
  return !!(
    question.question_number &&
    question.chinese_text &&
    question.option_a_chinese &&
    question.option_b_chinese &&
    question.option_c_chinese &&
    question.option_d_chinese &&
    question.correct_answer
  );
}
