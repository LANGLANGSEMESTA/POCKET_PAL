# Question Bank Upload Format Guide

This document explains how to prepare and upload questions to the High-Volume Question Bank Manager.

## Overview

The system accepts multiple `.txt` or `.json` files containing question arrays. The smart parser automatically extracts JSON arrays from AI chat outputs, preserving LaTeX formulas.

## JSON Format

Each file should contain a JSON array of question objects:

```json
[
  {
    "id": "CSCA-MATH-0001",
    "main_category": "Mathematics",
    "sub_topic": "Algebra",
    "difficulty": "Medium",
    "question_zh": "求解方程 $x^2 + 5x + 6 = 0$ 的根",
    "question_py": "qiú jiě fāng chéng $x^2 + 5x + 6 = 0$ de gēn",
    "question_en": "Solve the equation $x^2 + 5x + 6 = 0$ for its roots",
    "options": {
      "A": "$x = -2$ 或 $x = -3$",
      "B": "$x = 2$ 或 $x = 3$",
      "C": "$x = -1$ 或 $x = -6$",
      "D": "$x = 1$ 或 $x = 6$"
    },
    "answer": "A",
    "explanation_en": "Factor the quadratic: $(x+2)(x+3) = 0$, so $x = -2$ or $x = -3$",
    "typography_config": {}
  }
]
```

## Field Descriptions

### Required Fields

- **`id` or `external_id`**: Unique identifier (e.g., "CSCA-MATH-0001")
- **`main_category`**: Top-level category (e.g., "Mathematics", "Physics", "Chemistry")
- **`sub_topic`**: Sub-category (e.g., "Algebra", "Geometry", "Trigonometry")
- **`difficulty`**: Difficulty level ("Easy", "Medium", "Hard", "Expert")
- **`question_zh`**: Question text in Chinese (supports LaTeX with `$...$` for inline and `$$...$$` for display)
- **`question_en`**: Question text in English
- **`options`**: Object with keys A, B, C, D containing answer choices
- **`answer`**: Correct answer letter ("A", "B", "C", or "D")

### Optional Fields

- **`question_py`**: Question text in Pinyin romanization
- **`explanation_en`**: English explanation of the answer
- **`explanation_chinese`**: Chinese explanation of the answer
- **`typography_config`**: Custom LaTeX rendering configuration (JSON object)

## LaTeX Support

The system fully supports LaTeX mathematical notation with **automatic backslash handling**:

### How It Works

1. **Write LaTeX with single backslashes** in your JSON files (e.g., `\frac`, `\sqrt`, `\log`)
2. The smart parser **automatically escapes backslashes** for JSON parsing
3. After parsing, backslashes are **converted back to single** for KaTeX rendering
4. LaTeX formulas render perfectly in the preview and database

### Important: No Manual Escaping Required

You do NOT need to escape backslashes in your source files. The parser handles this automatically:

**Correct Format (Single Backslash):**
```json
{
  "question_en": "Solve $\frac{x^2 + 5x + 6}{x + 2}$",
  "options": {
    "A": "$\sqrt{x}$",
    "B": "$\log(x)$"
  }
}
```

**Incorrect Format (Double Backslash - DON'T DO THIS):**
```json
{
  "question_en": "Solve $\\frac{x^2 + 5x + 6}{x + 2}$"
}
```

The system preserves LaTeX exactly as written while ensuring valid JSON parsing.

### Inline Math
Use `$` for inline formulas: `$x^2 + 5x + 6 = 0$`

### Display Math
Use `$$` for display formulas:
```
$$\frac{-b \pm \sqrt{b^2 - 4ac}}{2a}$$
```

### Common LaTeX Commands

- Fractions: `\frac{numerator}{denominator}`
- Square roots: `\sqrt{expression}`
- Exponents: `x^2`, `e^{-x}`
- Subscripts: `x_1`, `a_{n+1}`
- Greek letters: `\alpha`, `\beta`, `\theta`
- Trig functions: `\sin`, `\cos`, `\tan`, `\log`
- Integrals: `\int`, `\sum`, `\prod`
- Limits: `\lim_{x \to 0}`

## Alternative Format (Expanded)

The parser also accepts the expanded format used by the existing system:

```json
[
  {
    "external_id": "CSCA-PHYS-0001",
    "subject": "Physics",
    "category": "Mechanics",
    "subcategory": "Kinematics",
    "difficulty": "Hard",
    "chinese_text": "一物体以初速度 $v_0$ 抛出...",
    "pinyin_text": "yī wù tǐ yǐ chū sù dù $v_0$ pāo chū...",
    "english_text": "An object is thrown with initial velocity $v_0$...",
    "option_a_chinese": "$t = \\frac{v_0}{g}$",
    "option_b_chinese": "$t = \\frac{2v_0}{g}$",
    "option_c_chinese": "$t = \\frac{v_0}{2g}$",
    "option_d_chinese": "$t = \\frac{3v_0}{2g}$",
    "option_a_english": "$t = \\frac{v_0}{g}$",
    "option_b_english": "$t = \\frac{2v_0}{g}$",
    "option_c_english": "$t = \\frac{v_0}{2g}$",
    "option_d_english": "$t = \\frac{3v_0}{2g}$",
    "correct_answer": "B",
    "explanation_english": "The time to reach maximum height is $t = \\frac{v_0}{g}$, so total flight time is $2t = \\frac{2v_0}{g}$"
  }
]
```

## Auto-Normalization

The parser automatically:

1. **Extracts JSON**: Finds the first `[` and last `]` to extract the array
2. **Maps Fields**: Converts between field name variants
3. **Normalizes Difficulty**: Converts variations to standard levels
4. **Preserves LaTeX**: Keeps all backslashes and special characters
5. **Generates IDs**: Creates auto-IDs if none provided

## Upload Steps

1. **Prepare Files**: Create one or more `.json` or `.txt` files
2. **Access Admin Panel**: Go to Admin → Bulk Upload
3. **Drag & Drop**: Drop files onto the upload zone
4. **Review**: Check the parse results and fix any errors
5. **Sync**: Click "Sync to Cloud" to upload to Supabase
6. **Verify**: Browse the Question Bank to confirm upload

## Tips for Best Results

- **Use unique IDs**: Ensures proper upsert behavior
- **Escape backslashes**: LaTeX uses single backslashes (e.g., `\frac`)
- **Test LaTeX**: Preview questions after upload to verify rendering
- **Batch files**: Upload multiple files at once for efficiency
- **Check errors**: Review parse results before syncing

## Example Multi-File Upload

**File 1: algebra-easy.json**
```json
[
  {"id": "CSCA-MATH-001", "main_category": "Mathematics", "sub_topic": "Algebra", "difficulty": "Easy", ...},
  {"id": "CSCA-MATH-002", "main_category": "Mathematics", "sub_topic": "Algebra", "difficulty": "Easy", ...}
]
```

**File 2: algebra-hard.json**
```json
[
  {"id": "CSCA-MATH-101", "main_category": "Mathematics", "sub_topic": "Algebra", "difficulty": "Hard", ...},
  {"id": "CSCA-MATH-102", "main_category": "Mathematics", "sub_topic": "Algebra", "difficulty": "Hard", ...}
]
```

The system will merge all arrays into a single master batch and upsert to the database.

## Database Schema

Questions are stored in the `question_bank` table with these key fields:

- `external_id` (unique identifier)
- `main_category`, `sub_topic`, `difficulty`
- `question_zh`, `question_py`, `question_en`
- `options` (JSONB)
- `answer`
- `explanation_en`
- `typography_config` (JSONB)

The system uses `external_id` for upsert operations, so uploading the same ID will update the existing record.
