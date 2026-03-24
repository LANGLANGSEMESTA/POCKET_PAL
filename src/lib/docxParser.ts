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

function isQuestionComplete(q: Partial<ParsedQuestion>): boolean {
  const hasAllRequired = !!(
    q.question_number &&
    q.chinese_text &&
    q.option_a_chinese &&
    q.option_b_chinese &&
    q.option_c_chinese &&
    q.option_d_chinese &&
    q.correct_answer
  );

  if (!hasAllRequired) {
    console.log('Question incomplete:', {
      number: q.question_number,
      hasText: !!q.chinese_text,
      hasA: !!q.option_a_chinese,
      hasB: !!q.option_b_chinese,
      hasC: !!q.option_c_chinese,
      hasD: !!q.option_d_chinese,
      hasAnswer: !!q.correct_answer
    });
  }

  return hasAllRequired;
}

export async function parseDocxQuestions(file: File): Promise<ParsedQuestion[]> {
  console.log('Starting DOCX parsing for file:', file.name);

  const arrayBuffer = await file.arrayBuffer();
  const result = await mammoth.extractRawText({ arrayBuffer });
  const text = result.value;

  console.log('Extracted text from DOCX (first 1000 chars):', text.substring(0, 1000));
  console.log('Total text length:', text.length);

  const lines = text.split('\n').map(line => line.trim()).filter(line => line);
  console.log('Total non-empty lines:', lines.length);
  console.log('First 20 lines:', lines.slice(0, 20));

  const questions: ParsedQuestion[] = [];
  let currentQuestion: Partial<ParsedQuestion> = {};
  let questionText: string[] = [];
  let currentOptionKey: string | null = null;
  let currentOptionText: string[] = [];

  const saveCurrentOption = () => {
    if (currentOptionKey && currentOptionText.length > 0) {
      const optionKey = `option_${currentOptionKey.toLowerCase()}_chinese` as keyof ParsedQuestion;
      (currentQuestion as any)[optionKey] = currentOptionText.join(' ').trim();
      console.log(`Saved option ${currentOptionKey}:`, currentOptionText.join(' ').substring(0, 50));
      currentOptionText = [];
    }
  };

  const saveCurrentQuestion = () => {
    saveCurrentOption();

    if (questionText.length > 0 && !currentQuestion.chinese_text) {
      currentQuestion.chinese_text = questionText.join(' ').trim();
      questionText = [];
    }

    if (currentQuestion.question_number && isQuestionComplete(currentQuestion)) {
      console.log(`Pushing complete question #${currentQuestion.question_number}`);
      questions.push(currentQuestion as ParsedQuestion);
    } else if (currentQuestion.question_number) {
      console.warn(`Skipping incomplete question #${currentQuestion.question_number}`);
    }
  };

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];

    const questionMatch = line.match(/^(\d+)[\.\)、]\s*(.*)$/);
    if (questionMatch && !line.match(/^[A-E][\.\)、]/i)) {
      console.log(`\n=== Found question #${questionMatch[1]} ===`);

      saveCurrentQuestion();

      currentQuestion = {
        question_number: parseInt(questionMatch[1]),
      };
      questionText = questionMatch[2] ? [questionMatch[2]] : [];
      currentOptionKey = null;
      currentOptionText = [];
      continue;
    }

    const optionMatch = line.match(/^([A-E])[\.\)、]\s*(.*)$/i);
    if (optionMatch) {
      const option = optionMatch[1].toUpperCase();
      console.log(`Found option ${option}`);

      saveCurrentOption();

      if (questionText.length > 0 && !currentQuestion.chinese_text) {
        currentQuestion.chinese_text = questionText.join(' ').trim();
        questionText = [];
      }

      currentOptionKey = option;
      currentOptionText = optionMatch[2] ? [optionMatch[2]] : [];
      continue;
    }

    const answerMatch = line.match(/^(?:Jawaban|Answer|Ans|Kunci|Key|答案|正确答案|Correct|Pembahasan)[:：\s]*([A-E])/i);
    if (answerMatch) {
      saveCurrentOption();
      currentQuestion.correct_answer = answerMatch[1].toUpperCase();
      console.log(`Found answer: ${currentQuestion.correct_answer}`);
      currentOptionKey = null;
      continue;
    }

    const categoryMatch = line.match(/^(?:Kategori|Category|类别|Topik|Topic)[:：\s]*(.+)/i);
    if (categoryMatch) {
      currentQuestion.category = categoryMatch[1].trim();
      console.log(`Found category: ${currentQuestion.category}`);
      continue;
    }

    const difficultyMatch = line.match(/^(?:Tingkat|Difficulty|难度|Level|Kesulitan)[:：\s]*(.+)/i);
    if (difficultyMatch) {
      let difficulty = difficultyMatch[1].trim();
      if (/^(mudah|简单|easy)/i.test(difficulty)) difficulty = 'Easy';
      else if (/^(sedang|中等|medium)/i.test(difficulty)) difficulty = 'Medium';
      else if (/^(sulit|困难|hard)/i.test(difficulty)) difficulty = 'Hard';

      currentQuestion.difficulty = difficulty;
      console.log(`Found difficulty: ${currentQuestion.difficulty}`);
      continue;
    }

    if (line) {
      if (currentOptionKey) {
        currentOptionText.push(line);
      } else if (currentQuestion.question_number && !currentQuestion.chinese_text) {
        questionText.push(line);
      }
    }
  }

  saveCurrentQuestion();

  console.log(`\n=== Parsing complete ===`);
  console.log(`Total questions parsed: ${questions.length}`);
  console.log('Summary:', questions.map(q => ({
    num: q.question_number,
    textLength: q.chinese_text?.length || 0,
    hasAllOptions: !!(q.option_a_chinese && q.option_b_chinese && q.option_c_chinese && q.option_d_chinese),
    answer: q.correct_answer,
    difficulty: q.difficulty,
    category: q.category
  })));

  return questions;
}
