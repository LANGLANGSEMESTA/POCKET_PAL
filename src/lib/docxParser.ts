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
  console.log('Starting DOCX parsing for file:', file.name);

  const arrayBuffer = await file.arrayBuffer();
  const result = await mammoth.extractRawText({ arrayBuffer });
  const text = result.value;

  console.log('Extracted text from DOCX (first 500 chars):', text.substring(0, 500));
  console.log('Total text length:', text.length);

  const lines = text.split('\n').map(line => line.trim()).filter(line => line);
  console.log('Total non-empty lines:', lines.length);
  console.log('First 10 lines:', lines.slice(0, 10));

  const questions: ParsedQuestion[] = [];

  let currentQuestion: Partial<ParsedQuestion> = {};
  let questionText = '';
  let currentOption: string | null = null;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    console.log(`Processing line ${i}:`, line);

    const questionMatch = line.match(/^(\d+)[\.\)]\s*(.+)/);
    if (questionMatch && !line.match(/^[A-E][\.\)]/)) {
      console.log('Found question:', questionMatch[1]);

      if (currentQuestion.question_number) {
        if (questionText) {
          currentQuestion.chinese_text = questionText.trim();
        }
        if (isQuestionComplete(currentQuestion)) {
          console.log('Pushing complete question:', currentQuestion.question_number);
          questions.push(currentQuestion as ParsedQuestion);
        } else {
          console.warn('Incomplete question skipped:', currentQuestion.question_number, currentQuestion);
        }
      }

      currentQuestion = {
        question_number: parseInt(questionMatch[1]),
      };
      questionText = questionMatch[2];
      currentOption = null;
      continue;
    }

    const optionMatch = line.match(/^([A-E])[\.\)]\s*(.+)/);
    if (optionMatch) {
      if (questionText && !currentQuestion.chinese_text) {
        currentQuestion.chinese_text = questionText.trim();
        questionText = '';
      }

      const option = optionMatch[1];
      const optionText = optionMatch[2];
      currentOption = option;

      console.log(`Found option ${option}:`, optionText.substring(0, 50));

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

    const answerMatch = line.match(/^(?:Jawaban|Answer|Ans|Kunci|Key|答案|正确答案|Correct)[:：\s]*([A-E])/i);
    if (answerMatch) {
      currentQuestion.correct_answer = answerMatch[1].toUpperCase();
      console.log('Found answer:', currentQuestion.correct_answer);
      currentOption = null;
      continue;
    }

    const categoryMatch = line.match(/^(?:Kategori|Category|类别|Topik|Topic)[:：\s]*(.+)/i);
    if (categoryMatch) {
      currentQuestion.category = categoryMatch[1].trim();
      console.log('Found category:', currentQuestion.category);
      currentOption = null;
      continue;
    }

    const difficultyMatch = line.match(/^(?:Tingkat|Difficulty|难度|Level|Kesulitan)[:：\s]*(.+)/i);
    if (difficultyMatch) {
      let difficulty = difficultyMatch[1].trim();
      if (/^(mudah|简单)/i.test(difficulty)) difficulty = 'Easy';
      else if (/^(sedang|中等)/i.test(difficulty)) difficulty = 'Medium';
      else if (/^(sulit|困难)/i.test(difficulty)) difficulty = 'Hard';

      currentQuestion.difficulty = difficulty;
      console.log('Found difficulty:', currentQuestion.difficulty);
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
      console.log('Pushing final question:', currentQuestion.question_number);
      questions.push(currentQuestion as ParsedQuestion);
    } else {
      console.warn('Final question incomplete, skipped:', currentQuestion.question_number, currentQuestion);
    }
  }

  console.log(`Parsing complete. Total questions parsed: ${questions.length}`);
  console.log('Parsed questions summary:', questions.map(q => ({
    num: q.question_number,
    hasText: !!q.chinese_text,
    hasOptions: !!(q.option_a_chinese && q.option_b_chinese && q.option_c_chinese && q.option_d_chinese),
    hasAnswer: !!q.correct_answer,
    difficulty: q.difficulty,
    category: q.category
  })));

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
