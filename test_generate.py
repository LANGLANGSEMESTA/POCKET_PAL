"""
test_generate.py — Test 3 soal dulu sebelum full run
Validasi ketat: zh/py/en harus berbeda dan benar

python test_generate.py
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
# VALIDASI KETAT
# ============================================================

def has_chinese(text: str) -> bool:
    """Cek apakah text mengandung karakter China."""
    return bool(re.search(r'[\u4e00-\u9fff]', text))

def has_pinyin(text: str) -> bool:
    """Cek apakah text mengandung pinyin (tone marks atau huruf latin)."""
    tone_marks = 'āáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ'
    has_tones = any(c in text for c in tone_marks)
    has_latin = bool(re.search(r'[a-zA-Z]', text))
    return has_tones or has_latin

def has_english(text: str) -> bool:
    """Cek apakah text mengandung kata bahasa Inggris."""
    return bool(re.search(r'[a-zA-Z]{2,}', text))

def is_too_short(text: str, min_len: int = 3) -> bool:
    return len(text.strip()) < min_len

def validate_question(q: dict) -> tuple[bool, str]:
    """
    Validasi ketat satu soal.
    Return (True, "") jika valid, (False, alasan) jika tidak.
    """
    required_fields = [
        'question_zh', 'question_py', 'question_en',
        'opt_a_zh', 'opt_a_py', 'opt_a_en',
        'opt_b_zh', 'opt_b_py', 'opt_b_en',
        'opt_c_zh', 'opt_c_py', 'opt_c_en',
        'opt_d_zh', 'opt_d_py', 'opt_d_en',
        'answer', 'difficulty'
    ]

    # Cek semua field ada
    for field in required_fields:
        if field not in q or not q[field]:
            return False, f"Field kosong: {field}"

    # Cek answer valid
    if q['answer'] not in ['A', 'B', 'C', 'D']:
        return False, f"Answer tidak valid: {q['answer']}"

    # Cek difficulty valid
    if q['difficulty'] not in ['Easy', 'Medium', 'Hard']:
        return False, f"Difficulty tidak valid: {q['difficulty']}"

    # Validasi zh fields — harus ada Chinese characters
    zh_fields = ['question_zh', 'opt_a_zh', 'opt_b_zh', 'opt_c_zh', 'opt_d_zh']
    for field in zh_fields:
        if not has_chinese(q[field]):
            return False, f"{field} tidak mengandung karakter China: '{q[field][:50]}'"
        if is_too_short(q[field], 3):
            return False, f"{field} terlalu pendek: '{q[field]}'"

    # Validasi py fields — harus ada pinyin/latin
    py_fields = ['question_py', 'opt_a_py', 'opt_b_py', 'opt_c_py', 'opt_d_py']
    for field in py_fields:
        if not has_pinyin(q[field]):
            return False, f"{field} tidak mengandung pinyin: '{q[field][:50]}'"
        if has_chinese(q[field]) and not has_pinyin(q[field]):
            return False, f"{field} masih Chinese bukan pinyin: '{q[field][:50]}'"
        if is_too_short(q[field], 3):
            return False, f"{field} terlalu pendek: '{q[field]}'"

    # Validasi en fields — harus ada English
    en_fields = ['question_en', 'opt_a_en', 'opt_b_en', 'opt_c_en', 'opt_d_en']
    for field in en_fields:
        if not has_english(q[field]):
            return False, f"{field} tidak mengandung English: '{q[field][:50]}'"
        if is_too_short(q[field], 3):
            return False, f"{field} terlalu pendek: '{q[field]}'"

    # Cek zh/py/en TIDAK sama satu sama lain
    if q['question_zh'] == q['question_py']:
        return False, "question_zh dan question_py sama persis!"
    if q['question_zh'] == q['question_en']:
        return False, "question_zh dan question_en sama persis!"
    if q['question_py'] == q['question_en']:
        return False, "question_py dan question_en sama persis!"

    # Cek options tidak semua sama
    zh_opts = [q['opt_a_zh'], q['opt_b_zh'], q['opt_c_zh'], q['opt_d_zh']]
    if len(set(zh_opts)) < 4:
        return False, f"Ada opsi zh yang duplikat: {zh_opts}"

    en_opts = [q['opt_a_en'], q['opt_b_en'], q['opt_c_en'], q['opt_d_en']]
    if len(set(en_opts)) < 4:
        return False, f"Ada opsi en yang duplikat: {en_opts}"

    return True, ""


# ============================================================
# PROMPT ANTHROPIC — SANGAT KETAT
# ============================================================

def build_prompt(subject: str, topic: str, subtopic: str, difficulty: str) -> str:
    return f"""You are an expert CSCA exam question writer. Generate exactly 1 multiple choice question.

Subject: {subject}
Topic: {topic}  
Subtopic: {subtopic}
Difficulty: {difficulty}

STRICT REQUIREMENTS:
1. question_zh: Must be REAL Chinese characters (汉字), minimum 10 characters. NOT pinyin, NOT English.
2. question_py: Must be REAL pinyin romanization with tone marks (āáǎà ēéěè etc), space between syllables. Example: "zhì liàng m = 5 kg de wù tǐ". NOT Chinese characters, NOT English sentences.
3. question_en: Must be REAL English sentences. NOT Chinese, NOT pinyin.
4. All opt_X_zh: Real Chinese characters
5. All opt_X_py: Real pinyin with tone marks  
6. All opt_X_en: Real English
7. zh/py/en must be COMPLETELY DIFFERENT from each other
8. answer: exactly one of A, B, C, D
9. difficulty: exactly "{difficulty}"
10. explanation_zh: Chinese explanation (汉字)
11. explanation_py: Pinyin explanation
12. explanation_en: English explanation

Return ONLY valid JSON, no markdown, no extra text:
{{
  "question_zh": "用中文写的题目（必须是汉字）",
  "question_py": "yòng pīn yīn xiě de tí mù（bì xū shì pīn yīn）",
  "question_en": "Question written in English",
  "opt_a_zh": "选项A中文",
  "opt_a_py": "xuǎn xiàng A pīn yīn",
  "opt_a_en": "Option A in English",
  "opt_b_zh": "选项B中文",
  "opt_b_py": "xuǎn xiàng B pīn yīn",
  "opt_b_en": "Option B in English",
  "opt_c_zh": "选项C中文",
  "opt_c_py": "xuǎn xiàng C pīn yīn",
  "opt_c_en": "Option C in English",
  "opt_d_zh": "选项D中文",
  "opt_d_py": "xuǎn xiàng D pīn yīn",
  "opt_d_en": "Option D in English",
  "answer": "A",
  "difficulty": "{difficulty}",
  "explanation_zh": "中文解析",
  "explanation_py": "zhōng wén jiě xī pīn yīn",
  "explanation_en": "English explanation"
}}"""


def call_anthropic(subject: str, topic: str, subtopic: str, difficulty: str) -> dict | None:
    prompt = build_prompt(subject, topic, subtopic, difficulty)
    
    try:
        resp = requests.post(
            "https://api.anthropic.com/v1/messages",
            headers=ANTHROPIC_HEADERS,
            json={
                "model": "claude-haiku-4-5-20251001",
                "max_tokens": 2000,
                "messages": [{"role": "user", "content": prompt}]
            },
            timeout=60
        )

        if resp.status_code != 200:
            print(f"  API Error: {resp.status_code} — {resp.text[:200]}")
            return None

        text = resp.json()["content"][0]["text"].strip()

        # Clean JSON
        if "```json" in text:
            text = text.split("```json")[1].split("```")[0].strip()
        elif "```" in text:
            text = text.split("```")[1].split("```")[0].strip()

        # Find JSON object
        start = text.find('{')
        end = text.rfind('}') + 1
        if start >= 0 and end > start:
            text = text[start:end]

        return json.loads(text)

    except json.JSONDecodeError as e:
        print(f"  JSON parse error: {e}")
        print(f"  Raw text: {text[:300]}")
        return None
    except Exception as e:
        print(f"  Error: {e}")
        return None


def main():
    print("=" * 60)
    print("TEST GENERATE — 3 soal saja")
    print("Validasi ketat zh/py/en sebelum full run")
    print("=" * 60)

    # 3 test cases dari topic yang kurang soalnya
    test_cases = [
        ("Physics", "Modern Physics", "Photoelectric Effect", "Medium"),
        ("Chemistry", "Chemical Experiments and Applications", "Gas preparation and identification", "Easy"),
        ("Mathematics", "Sets and Inequalities", "Quadratic inequalities", "Medium"),
    ]

    all_passed = True

    for i, (subject, topic, subtopic, difficulty) in enumerate(test_cases, 1):
        print(f"\n[Test {i}/3] {subject} — {subtopic} ({difficulty})")
        print("  Calling Anthropic API...", end="", flush=True)

        q = call_anthropic(subject, topic, subtopic, difficulty)

        if not q:
            print(" FAILED — API tidak return data")
            all_passed = False
            continue

        print(" OK")

        # Tambah subject dan topic
        q['subject'] = subject
        q['topic'] = topic

        # Validasi
        valid, reason = validate_question(q)

        if not valid:
            print(f"  ❌ VALIDASI GAGAL: {reason}")
            all_passed = False
        else:
            print(f"  ✅ VALIDASI PASSED")
            print(f"  ZH: {q['question_zh'][:60]}...")
            print(f"  PY: {q['question_py'][:60]}...")
            print(f"  EN: {q['question_en'][:60]}...")
            print(f"  Answer: {q['answer']} | Difficulty: {q['difficulty']}")
            print(f"  Opts ZH: {q['opt_a_zh']} / {q['opt_b_zh']} / {q['opt_c_zh']} / {q['opt_d_zh']}")
            print(f"  Opts EN: {q['opt_a_en']} / {q['opt_b_en']} / {q['opt_c_en']} / {q['opt_d_en']}")

    print("\n" + "=" * 60)
    if all_passed:
        print("✅ SEMUA TEST PASSED — Aman untuk full run!")
        print("Jalankan: python generate_full.py")
    else:
        print("❌ ADA TEST GAGAL — Jangan jalankan full run dulu!")
        print("Laporkan hasilnya untuk diperbaiki.")


if __name__ == "__main__":
    main()
