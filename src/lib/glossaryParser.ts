import mammoth from 'mammoth';

interface ParsedGlossaryTerm {
  term_chinese: string;
  term_pinyin?: string;
  term_english?: string;
  definition_chinese?: string;
  definition_pinyin?: string;
  definition_english?: string;
  example_chinese?: string;
  example_pinyin?: string;
  example_english?: string;
  category?: string;
  difficulty_level?: string;
}

export async function parseGlossaryDocx(file: File): Promise<ParsedGlossaryTerm[]> {
  const arrayBuffer = await file.arrayBuffer();
  const result = await mammoth.extractRawText({ arrayBuffer });
  const text = result.value;

  const lines = text.split('\n').map(line => line.trim()).filter(line => line);
  const terms: ParsedGlossaryTerm[] = [];

  let currentTerm: Partial<ParsedGlossaryTerm> = {};
  let mode: 'term' | 'definition' | 'example' | null = null;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];

    if (line.match(/^[\u4e00-\u9fa5]+$/)) {
      if (currentTerm.term_chinese) {
        if (isTermValid(currentTerm)) {
          terms.push(currentTerm as ParsedGlossaryTerm);
        }
        currentTerm = {};
      }

      currentTerm.term_chinese = line;
      mode = 'term';
      continue;
    }

    const pinyinMatch = line.match(/^(?:Pinyin|拼音)[:：\s]*(.+)/i);
    if (pinyinMatch) {
      if (mode === 'term') {
        currentTerm.term_pinyin = pinyinMatch[1].trim();
      } else if (mode === 'definition') {
        currentTerm.definition_pinyin = pinyinMatch[1].trim();
      } else if (mode === 'example') {
        currentTerm.example_pinyin = pinyinMatch[1].trim();
      }
      continue;
    }

    const englishMatch = line.match(/^(?:English|英文|Inggris)[:：\s]*(.+)/i);
    if (englishMatch) {
      if (mode === 'term') {
        currentTerm.term_english = englishMatch[1].trim();
      } else if (mode === 'definition') {
        currentTerm.definition_english = englishMatch[1].trim();
      } else if (mode === 'example') {
        currentTerm.example_english = englishMatch[1].trim();
      }
      continue;
    }

    const definitionMatch = line.match(/^(?:Definition|定义|Definisi)[:：\s]*(.+)/i);
    if (definitionMatch) {
      currentTerm.definition_chinese = definitionMatch[1].trim();
      mode = 'definition';
      continue;
    }

    const exampleMatch = line.match(/^(?:Example|例子|Contoh)[:：\s]*(.+)/i);
    if (exampleMatch) {
      currentTerm.example_chinese = exampleMatch[1].trim();
      mode = 'example';
      continue;
    }

    const categoryMatch = line.match(/^(?:Category|类别|Kategori)[:：\s]*(.+)/i);
    if (categoryMatch) {
      currentTerm.category = categoryMatch[1].trim();
      continue;
    }

    const difficultyMatch = line.match(/^(?:Difficulty|难度|Tingkat)[:：\s]*(.+)/i);
    if (difficultyMatch) {
      const difficulty = difficultyMatch[1].trim().toLowerCase();
      if (['beginner', 'intermediate', 'advanced'].includes(difficulty)) {
        currentTerm.difficulty_level = difficulty;
      }
      continue;
    }

    if (line && currentTerm.term_chinese) {
      if (line.match(/^[A-Za-z\s,.\-\(\)]+$/)) {
        if (!currentTerm.term_english && mode === 'term') {
          currentTerm.term_english = line;
        } else if (!currentTerm.definition_english && mode === 'definition') {
          currentTerm.definition_english = line;
        } else if (!currentTerm.example_english && mode === 'example') {
          currentTerm.example_english = line;
        }
      } else if (line.match(/^[\u4e00-\u9fa5\s，。、！？]+$/)) {
        if (!currentTerm.definition_chinese && mode !== 'term') {
          currentTerm.definition_chinese = line;
          mode = 'definition';
        } else if (!currentTerm.example_chinese && mode === 'example') {
          currentTerm.example_chinese = line;
        }
      }
    }
  }

  if (currentTerm.term_chinese && isTermValid(currentTerm)) {
    terms.push(currentTerm as ParsedGlossaryTerm);
  }

  return terms;
}

function isTermValid(term: Partial<ParsedGlossaryTerm>): boolean {
  return !!(term.term_chinese && (term.term_english || term.definition_english));
}

export function parseSimpleGlossaryDocx(text: string, defaultSubject: string = 'mathematics'): ParsedGlossaryTerm[] {
  const lines = text.split('\n').map(line => line.trim()).filter(line => line);
  const terms: ParsedGlossaryTerm[] = [];

  for (const line of lines) {
    const parts = line.split(/[：:|\t]/);

    if (parts.length >= 2) {
      const chinese = parts[0].trim();
      const english = parts.slice(1).join(' ').trim();

      if (chinese && english && chinese.match(/[\u4e00-\u9fa5]/)) {
        terms.push({
          term_chinese: chinese,
          term_english: english,
          definition_english: english,
        });
      }
    } else if (line.match(/^[\u4e00-\u9fa5]+\s+[A-Za-z]/)) {
      const match = line.match(/^([\u4e00-\u9fa5]+)\s+(.+)$/);
      if (match) {
        terms.push({
          term_chinese: match[1].trim(),
          term_english: match[2].trim(),
          definition_english: match[2].trim(),
        });
      }
    }
  }

  return terms;
}
