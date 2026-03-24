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
  const fullText = result.value;

  console.log('Total text length:', fullText.length);

  const answerKeyIndex = fullText.indexOf('KUNCI JAWABAN');
  let questionText = fullText;
  let answerKeyText = '';

  if (answerKeyIndex > -1) {
    questionText = fullText.substring(0, answerKeyIndex);
    answerKeyText = fullText.substring(answerKeyIndex);
    console.log('Found answer key section');
  }

  const answerMap = new Map<number, string>();
  if (answerKeyText) {
    const answerLines = answerKeyText.split('\n');
    answerLines.forEach(line => {
      const match = line.match(/^Soal\s+(\d+):\s+([A-E])/i);
      if (match) {
        const qNum = parseInt(match[1]);
        const answer = match[2].toUpperCase();
        answerMap.set(qNum, answer);
        console.log(`Found answer for Soal ${qNum}: ${answer}`);
      }
    });
  }

  const lines = questionText.split('\n').map(line => line.trim());
  console.log('Total question section lines:', lines.length);

  const questions: ParsedQuestion[] = [];
  let currentQuestion: Partial<ParsedQuestion> | null = null;
  let currentOptionKey: string | null = null;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];

    if (!line) continue;

    const soalMatch = line.match(/^Soal\s+(\d+)/i);
    if (soalMatch) {
      if (currentQuestion && currentQuestion.question_number) {
        if (isQuestionComplete(currentQuestion)) {
          questions.push(currentQuestion as ParsedQuestion);
        }
      }

      const questionNum = parseInt(soalMatch[1]);
      console.log(`\n=== Found Soal ${questionNum} ===`);

      currentQuestion = {
        question_number: questionNum,
        chinese_text: '',
        option_a_chinese: '',
        option_b_chinese: '',
        option_c_chinese: '',
        option_d_chinese: '',
        correct_answer: answerMap.get(questionNum) || ''
      };
      currentOptionKey = null;
      continue;
    }

    if (!currentQuestion) continue;

    const hanziMatch = line.match(/^Hanzi:\s*(.+)/i);
    if (hanziMatch) {
      currentQuestion.chinese_text = hanziMatch[1].trim();
      console.log(`  Hanzi: ${currentQuestion.chinese_text.substring(0, 50)}...`);
      continue;
    }

    const optionMatch = line.match(/^([A-E])\.\s*(.+)/i);
    if (optionMatch) {
      const option = optionMatch[1].toUpperCase();
      const optionText = optionMatch[2].trim();
      currentOptionKey = option;

      console.log(`  Option ${option}: ${optionText}`);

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

    const categoryMatch = line.match(/^Bagian\s+\d+:\s*(.+)/i);
    if (categoryMatch && currentQuestion) {
      currentQuestion.category = categoryMatch[1].trim();
      console.log(`  Category: ${currentQuestion.category}`);
      continue;
    }
  }

  if (currentQuestion && currentQuestion.question_number) {
    if (isQuestionComplete(currentQuestion)) {
      questions.push(currentQuestion as ParsedQuestion);
    }
  }

  console.log(`\n=== Parsing complete ===`);
  console.log(`Total questions parsed: ${questions.length}`);
  console.log('Summary:', questions.map(q => ({
    num: q.question_number,
    hasText: !!q.chinese_text,
    hasAllOptions: !!(q.option_a_chinese && q.option_b_chinese && q.option_c_chinese && q.option_d_chinese),
    answer: q.correct_answer || 'MISSING',
    category: q.category
  })));

  return questions;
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
    console.log(`Question ${q.question_number} incomplete:`, {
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
