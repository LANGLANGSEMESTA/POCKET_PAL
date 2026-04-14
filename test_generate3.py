"""
test_generate3.py — Test 3 soal dengan fix apostrophe & opsi numerik
python test_generate3.py
"""

import requests
import json
import re

ANTHROPIC_KEY = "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"
SUPABASE_URL = "https://fcptvhbgrvnopcvcvrwm.supabase.co"
SUPABASE_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImZjcHR2aGJncnZub3BjdmN2cndtIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc3Mzc4NzQ0NCwiZXhwIjoyMDg5MzYzNDQ0fQ.b-H6QY-mZo2jDpqC7ddx-1DWea7RwZlcXMio-R74weU"

SUPABASE_HEADERS = {
    "apikey": SUPABASE_KEY,
    "Authorization": f"Bearer {SUPABASE_KEY}",
    "Content-Type": "application/json",
    "Prefer": "return=minimal"
}

ANTHROPIC_HEADERS = {
    "x-api-key": ANTHROPIC_KEY,
    "anthropic-version": "2023-06-01",
    "Content-Type": "application/json"
}


# ============================================================
# HELPERS
# ============================================================

def has_chinese(text: str) -> bool:
    return bool(re.search(r'[\u4e00-\u9fff]', text))

def has_pinyin_tones(text: str) -> bool:
    tone_marks = 'āáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ'
    return any(c in text for c in tone_marks)

def has_latin(text: str) -> bool:
    return bool(re.search(r'[a-zA-Z]{2,}', text))

def is_numeric_option(text: str) -> bool:
    """Opsi numerik/formula — tidak wajib trilingual."""
    stripped = re.sub(r'[\d\s\.\,\+\-\*\/\^\(\)\[\]\{\}<>=≤≥±×÷∞πeVJNmskgΩ%°~₁₂₃⁰¹²³·]', '', text).strip()
    return len(stripped) < 3

def fix_json_string(text: str) -> str:
    """Fix common JSON issues dari API response."""
    # Hapus markdown
    if "```json" in text:
        text = text.split("```json")[1].split("```")[0].strip()
    elif "```" in text:
        text = text.split("```")[1].split("```")[0].strip()

    # Find JSON array atau object
    if '[' in text:
        start = text.find('[')
        end = text.rfind(']') + 1
        if end > start:
            text = text[start:end]
    elif '{' in text:
        start = text.find('{')
        end = text.rfind('}') + 1
        if end > start:
            text = text[start:end]
            text = f"[{text}]"

    return text

def safe_parse_json(text: str) -> list:
    """Parse JSON dengan multiple fallback strategies."""
    text = fix_json_string(text)

    # Strategy 1: Direct parse
    try:
        result = json.loads(text)
        return result if isinstance(result, list) else [result]
    except json.JSONDecodeError:
        pass

    # Strategy 2: Fix apostrophes dalam string values
    # Ganti ' yang bukan bagian dari JSON structure
    try:
        # Replace smart quotes
        text2 = text.replace('\u2019', "'").replace('\u2018', "'")
        text2 = text2.replace('\u201c', '"').replace('\u201d', '"')
        result = json.loads(text2)
        return result if isinstance(result, list) else [result]
    except json.JSONDecodeError:
        pass

    # Strategy 3: Extract individual JSON objects
    results = []
    pattern = r'\{[^{}]*(?:\{[^{}]*\}[^{}]*)?\}'
    matches = re.findall(pattern, text, re.DOTALL)
    for match in matches:
        try:
            obj = json.loads(match)
            if 'question_zh' in obj:
                results.append(obj)
        except:
            pass

    return results


# ============================================================
# VALIDASI
# ============================================================

def validate_question(q: dict) -> tuple:
    required = [
        'question_zh', 'question_py', 'question_en',
        'opt_a_zh', 'opt_a_py', 'opt_a_en',
        'opt_b_zh', 'opt_b_py', 'opt_b_en',
        'opt_c_zh', 'opt_c_py', 'opt_c_en',
        'opt_d_zh', 'opt_d_py', 'opt_d_en',
        'answer', 'difficulty',
        'explanation_zh', 'explanation_py', 'explanation_en'
    ]

    for field in required:
        if field not in q or not str(q[field]).strip():
            return False, f"Field kosong: {field}"

    if q['answer'] not in ['A', 'B', 'C', 'D']:
        return False, f"Answer tidak valid: {q['answer']}"

    if q['difficulty'] not in ['Easy', 'Medium', 'Hard']:
        return False, f"Difficulty tidak valid: {q['difficulty']}"

    # Validasi soal utama
    if not has_chinese(q['question_zh']):
        return False, f"question_zh tidak ada Chinese: '{q['question_zh'][:50]}'"
    if len(q['question_zh'].strip()) < 8:
        return False, f"question_zh terlalu pendek"
    if not (has_pinyin_tones(q['question_py']) or has_latin(q['question_py'])):
        return False, f"question_py bukan pinyin: '{q['question_py'][:50]}'"
    if has_chinese(q['question_py']) and not has_pinyin_tones(q['question_py']):
        return False, f"question_py masih Chinese"
    if not has_latin(q['question_en']):
        return False, f"question_en tidak ada English"
    if q['question_zh'] == q['question_en']:
        return False, "question_zh == question_en"

    # Validasi opsi — longgar untuk numerik
    for opt in ['a', 'b', 'c', 'd']:
        zh = str(q.get(f'opt_{opt}_zh', ''))
        py = str(q.get(f'opt_{opt}_py', ''))
        en = str(q.get(f'opt_{opt}_en', ''))

        if not zh.strip():
            return False, f"opt_{opt}_zh kosong"

        if is_numeric_option(zh):
            continue  # Numerik: skip validasi bahasa

        if not has_chinese(zh):
            return False, f"opt_{opt}_zh tidak ada Chinese: '{zh}'"
        if not (has_pinyin_tones(py) or has_latin(py)):
            return False, f"opt_{opt}_py bukan pinyin: '{py}'"
        if not has_latin(en):
            return False, f"opt_{opt}_en tidak ada English: '{en}'"

    # Opsi tidak duplikat
    zh_opts = [str(q[f'opt_{o}_zh']) for o in ['a','b','c','d']]
    if len(set(zh_opts)) < 4:
        return False, f"Opsi duplikat: {zh_opts}"

    # Validasi explanation
    if not has_chinese(q['explanation_zh']):
        return False, "explanation_zh tidak ada Chinese"
    if not (has_pinyin_tones(q['explanation_py']) or has_latin(q['explanation_py'])):
        return False, "explanation_py bukan pinyin"
    if not has_latin(q['explanation_en']):
        return False, "explanation_en tidak ada English"

    return True, ""


def normalize_numeric_opts(q: dict) -> dict:
    """
    Untuk opsi numerik: pastikan zh=py=en agar konsisten di DB.
    Untuk opsi konseptual: biarkan trilingual.
    """
    for opt in ['a', 'b', 'c', 'd']:
        zh = str(q.get(f'opt_{opt}_zh', ''))
        if is_numeric_option(zh):
            # Numerik: samakan py dan en dengan zh
            q[f'opt_{opt}_py'] = zh
            q[f'opt_{opt}_en'] = zh
    return q


# ============================================================
# PROMPT
# ============================================================

def build_prompt(subject: str, topic: str, subtopic: str, difficulty: str) -> str:
    difficulty_guide = {
        "Easy": "satu langkah kalkulasi atau identifikasi konsep dasar",
        "Medium": "dua hingga tiga langkah kalkulasi atau analisis",
        "Hard": "multi-langkah, gabungan beberapa konsep, analisis mendalam"
    }

    return f"""You are an expert CSCA 2025 exam question writer. Create 1 multiple choice question.

Subject: {subject}
Topic: {topic}
Subtopic: {subtopic}  
Difficulty: {difficulty} — {difficulty_guide[difficulty]}

STRICT RULES:

COHERENCE (most important):
- The question, options, and explanation must all be about the SAME concept
- Wrong options (distractors) must be plausible common mistakes, not random
- Explanation must say WHY the correct answer is right AND why others are wrong

LANGUAGE RULES:
- question_zh: Real Chinese characters (汉字), min 10 chars. Example: "质量为2kg的物体..."
- question_py: Pinyin with tone marks (āáǎà), NOT Chinese chars. Example: "zhì liàng wèi 2 kg..."  
- question_en: Natural English sentences. Example: "An object of mass 2 kg..."
- All three must be DIFFERENT from each other

OPTION RULES:
- For NUMERIC answers (numbers, formulas like "25 J", "2<x<3"): 
  set opt_X_zh = opt_X_py = opt_X_en (same value, all three identical)
- For CONCEPTUAL answers (words, phrases):
  opt_X_zh = Chinese, opt_X_py = pinyin, opt_X_en = English (all different)
- All 4 options must be different from each other
- Use straight quotes only, avoid apostrophes in text

EXPLANATION RULES:
- explanation_zh: Step-by-step in Chinese (汉字)
- explanation_py: Pinyin of the explanation
- explanation_en: English explanation (avoid contractions like don't, it's — use do not, it is)

Return ONLY a JSON array with no markdown:
[{{"question_zh":"...","question_py":"...","question_en":"...","opt_a_zh":"...","opt_a_py":"...","opt_a_en":"...","opt_b_zh":"...","opt_b_py":"...","opt_b_en":"...","opt_c_zh":"...","opt_c_py":"...","opt_c_en":"...","opt_d_zh":"...","opt_d_py":"...","opt_d_en":"...","answer":"A","difficulty":"{difficulty}","explanation_zh":"...","explanation_py":"...","explanation_en":"..."}}]"""


def call_anthropic(subject: str, topic: str, subtopic: str, difficulty: str) -> list:
    prompt = build_prompt(subject, topic, subtopic, difficulty)

    try:
        resp = requests.post(
            "https://api.anthropic.com/v1/messages",
            headers=ANTHROPIC_HEADERS,
            json={
                "model": "claude-haiku-4-5-20251001",
                "max_tokens": 2500,
                "messages": [{"role": "user", "content": prompt}]
            },
            timeout=60
        )

        if resp.status_code != 200:
            print(f"  API Error: {resp.status_code}")
            return []

        text = resp.json()["content"][0]["text"].strip()
        return safe_parse_json(text)

    except Exception as e:
        print(f"  Error: {e}")
        return []


def insert_to_supabase(questions: list) -> int:
    """Insert soal ke Supabase — hanya untuk test, insert 1 soal."""
    rows = []
    for q in questions:
        rows.append({
            "subject": q['subject'],
            "topic": q['topic'],
            "difficulty": q['difficulty'],
            "question_zh": q['question_zh'],
            "question_py": q['question_py'],
            "question_en": q['question_en'],
            "opt_a_zh": q['opt_a_zh'], "opt_a_py": q['opt_a_py'], "opt_a_en": q['opt_a_en'],
            "opt_b_zh": q['opt_b_zh'], "opt_b_py": q['opt_b_py'], "opt_b_en": q['opt_b_en'],
            "opt_c_zh": q['opt_c_zh'], "opt_c_py": q['opt_c_py'], "opt_c_en": q['opt_c_en'],
            "opt_d_zh": q['opt_d_zh'], "opt_d_py": q['opt_d_py'], "opt_d_en": q['opt_d_en'],
            "answer": q['answer'],
            "explanation_zh": q.get('explanation_zh', ''),
            "explanation_py": q.get('explanation_py', ''),
            "explanation_en": q.get('explanation_en', ''),
            "is_active": True
        })

    resp = requests.post(
        f"{SUPABASE_URL}/rest/v1/question_bank",
        headers=SUPABASE_HEADERS,
        json=rows,
        timeout=30
    )
    return len(rows) if resp.status_code in (200, 201) else 0


def main():
    print("=" * 60)
    print("TEST GENERATE v3 — 3 soal + INSERT ke Supabase")
    print("=" * 60)

    test_cases = [
        ("Physics", "Modern Physics", "Photoelectric Effect calculation", "Medium"),
        ("Chemistry", "Chemical Experiments and Applications", "Gas preparation and identification in laboratory", "Easy"),
        ("Mathematics", "Sets and Inequalities", "Solving quadratic inequalities step by step", "Medium"),
    ]

    all_passed = True
    passed_questions = []

    for i, (subject, topic, subtopic, difficulty) in enumerate(test_cases, 1):
        print(f"\n[Test {i}/3] {subject} — {subtopic} ({difficulty})")
        print("  Calling Anthropic API...", end="", flush=True)

        questions = call_anthropic(subject, topic, subtopic, difficulty)

        if not questions:
            print(" FAILED")
            all_passed = False
            continue

        print(f" OK")

        for q in questions:
            q['subject'] = subject
            q['topic'] = topic
            q = normalize_numeric_opts(q)

            valid, reason = validate_question(q)

            if not valid:
                print(f"  ❌ VALIDASI GAGAL: {reason}")
                all_passed = False
            else:
                print(f"  ✅ VALIDASI PASSED")
                print(f"  ZH: {q['question_zh'][:70]}")
                print(f"  PY: {q['question_py'][:70]}")
                print(f"  EN: {q['question_en'][:70]}")
                print(f"  Jawaban: {q['answer']} | Difficulty: {q['difficulty']}")
                print(f"  Opsi: {q['opt_a_zh']} | {q['opt_b_zh']} | {q['opt_c_zh']} | {q['opt_d_zh']}")
                print(f"  Expl ZH: {q['explanation_zh'][:80]}")
                print(f"  Expl EN: {q['explanation_en'][:80]}")
                passed_questions.append(q)

    print("\n" + "=" * 60)

    if all_passed and passed_questions:
        print(f"✅ SEMUA TEST PASSED!")
        confirm = input(f"\nInsert {len(passed_questions)} soal ke Supabase untuk verifikasi? (y/n): ")
        if confirm.lower() == 'y':
            inserted = insert_to_supabase(passed_questions)
            print(f"✅ {inserted} soal berhasil diinsert ke Supabase!")
            print("Cek di Supabase Table Editor → question_bank (urut by id DESC)")
        else:
            print("Skip insert.")
        print("\nKalau hasil di Supabase bagus → jalankan: python generate_full.py")
    else:
        print("❌ ADA TEST GAGAL — perbaiki dulu sebelum full run!")


if __name__ == "__main__":
    main()
