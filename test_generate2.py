"""
test_generate2.py — Test 3 soal dengan validasi yang diperbaiki
- Opsi numerik/formula tidak wajib ada karakter China
- Soal-pilihan-penjelasan harus nyambung
- zh/py/en harus benar-benar berbeda

python test_generate2.py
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
# VALIDASI
# ============================================================

def has_chinese(text: str) -> bool:
    return bool(re.search(r'[\u4e00-\u9fff]', text))

def has_pinyin_tones(text: str) -> bool:
    tone_marks = 'āáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ'
    return any(c in text for c in tone_marks)

def has_latin(text: str) -> bool:
    return bool(re.search(r'[a-zA-Z]{2,}', text))

def is_numeric_option(text: str) -> bool:
    """Cek apakah opsi ini adalah angka/formula murni seperti '1.6 eV', '2 < x < 3', '-3'"""
    # Strip dan cek apakah mayoritas adalah angka/simbol matematika
    stripped = re.sub(r'[\d\s\.\,\+\-\*\/\^\(\)\[\]\{\}<>=≤≥±×÷∞πeVJNmskgΩ%°~]', '', text).strip()
    # Kalau sisa karakter < 3, anggap numerik
    return len(stripped) < 3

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

    # Validasi SOAL UTAMA — wajib trilingual penuh
    if not has_chinese(q['question_zh']):
        return False, f"question_zh tidak ada karakter China: '{q['question_zh'][:50]}'"
    if len(q['question_zh'].strip()) < 8:
        return False, f"question_zh terlalu pendek: '{q['question_zh']}'"

    if not (has_pinyin_tones(q['question_py']) or has_latin(q['question_py'])):
        return False, f"question_py tidak ada pinyin/latin: '{q['question_py'][:50]}'"
    if has_chinese(q['question_py']) and not has_pinyin_tones(q['question_py']):
        return False, f"question_py masih Chinese bukan pinyin: '{q['question_py'][:50]}'"

    if not has_latin(q['question_en']):
        return False, f"question_en tidak ada English: '{q['question_en'][:50]}'"

    # Soal zh/py/en tidak boleh sama
    if q['question_zh'] == q['question_py']:
        return False, "question_zh dan question_py sama persis!"
    if q['question_zh'] == q['question_en']:
        return False, "question_zh dan question_en sama persis!"
    if q['question_py'] == q['question_en']:
        return False, "question_py dan question_en sama persis!"

    # Validasi OPSI — longgarkan untuk opsi numerik
    for opt in ['a', 'b', 'c', 'd']:
        zh = q[f'opt_{opt}_zh']
        py = q[f'opt_{opt}_py']
        en = q[f'opt_{opt}_en']

        # Kalau opsi numerik, cukup pastikan tidak kosong
        if is_numeric_option(zh):
            if not zh.strip():
                return False, f"opt_{opt}_zh kosong"
            # Untuk numerik, py dan en boleh sama dengan zh
            continue

        # Kalau opsi teks, validasi penuh
        if not has_chinese(zh) and not is_numeric_option(zh):
            return False, f"opt_{opt}_zh tidak ada Chinese dan bukan numerik: '{zh}'"
        if not (has_pinyin_tones(py) or has_latin(py)):
            return False, f"opt_{opt}_py tidak ada pinyin/latin: '{py}'"
        if not has_latin(en):
            return False, f"opt_{opt}_en tidak ada English: '{en}'"
        if zh == py and not is_numeric_option(zh):
            return False, f"opt_{opt}_zh dan py sama: '{zh}'"

    # Validasi EXPLANATION — wajib trilingual
    if not has_chinese(q['explanation_zh']):
        return False, f"explanation_zh tidak ada Chinese: '{q['explanation_zh'][:50]}'"
    if not (has_pinyin_tones(q['explanation_py']) or has_latin(q['explanation_py'])):
        return False, f"explanation_py tidak ada pinyin: '{q['explanation_py'][:50]}'"
    if not has_latin(q['explanation_en']):
        return False, f"explanation_en tidak ada English: '{q['explanation_en'][:50]}'"

    # Opsi tidak boleh semua sama
    zh_opts = [q['opt_a_zh'], q['opt_b_zh'], q['opt_c_zh'], q['opt_d_zh']]
    if len(set(zh_opts)) < 4:
        return False, f"Ada opsi zh yang duplikat: {zh_opts}"

    return True, ""


# ============================================================
# PROMPT — KETAT + NYAMBUNG
# ============================================================

def build_prompt(subject: str, topic: str, subtopic: str, difficulty: str, num_questions: int = 1) -> str:
    difficulty_guide = {
        "Easy": "satu langkah kalkulasi atau identifikasi konsep dasar",
        "Medium": "dua hingga tiga langkah kalkulasi atau analisis",
        "Hard": "multi-langkah, gabungan beberapa konsep, analisis mendalam"
    }

    return f"""Kamu adalah pembuat soal ujian CSCA (China Scholarship Council Admission) yang ahli.
Buat {num_questions} soal pilihan ganda berdasarkan silabus CSCA 2025 resmi.

Subject: {subject}
Topic: {topic}
Subtopic: {subtopic}
Difficulty: {difficulty} — {difficulty_guide[difficulty]}

ATURAN WAJIB:

1. KOHERENSI — soal, pilihan, dan penjelasan HARUS nyambung:
   - Soal menanyakan sesuatu yang spesifik
   - Pilihan A/B/C/D adalah jawaban yang masuk akal untuk soal tersebut
   - Pilihan yang salah (distraktor) harus plausibel, bukan asal-asalan
   - Penjelasan menjelaskan MENGAPA jawaban benar dan mengapa yang lain salah

2. BAHASA:
   - question_zh: Teks China asli (汉字), minimal 10 karakter
   - question_py: Romanisasi pinyin dengan tone marks (āáǎà), BUKAN huruf China
   - question_en: Bahasa Inggris yang natural
   - Ketiganya HARUS berbeda satu sama lain

3. OPSI JAWABAN:
   - Untuk soal numerik: opsi boleh berupa angka saja (misal "1.6 eV", "2 < x < 3")
   - Untuk soal konseptual: opsi harus trilingual (zh/py/en berbeda)
   - 4 opsi HARUS berbeda satu sama lain
   - Hanya 1 jawaban yang benar

4. PENJELASAN:
   - explanation_zh: China (汉字) — jelaskan step by step
   - explanation_py: Pinyin dari explanation_zh
   - explanation_en: English — sama makna dengan zh

5. FORMAT: Return ONLY JSON array, tanpa markdown, tanpa teks lain.

Contoh format yang BENAR untuk soal numerik:
{{
  "question_zh": "质量为2kg的物体以5m/s运动，其动能为多少？",
  "question_py": "zhì liàng wèi 2 kg de wù tǐ yǐ 5 m/s yùn dòng, qí dòng néng wèi duō shǎo?",
  "question_en": "An object of mass 2 kg moves at 5 m/s. What is its kinetic energy?",
  "opt_a_zh": "25 J",
  "opt_a_py": "25 J",
  "opt_a_en": "25 J",
  "opt_b_zh": "10 J",
  "opt_b_py": "10 J",
  "opt_b_en": "10 J",
  "opt_c_zh": "50 J",
  "opt_c_py": "50 J",
  "opt_c_en": "50 J",
  "opt_d_zh": "20 J",
  "opt_d_py": "20 J",
  "opt_d_en": "20 J",
  "answer": "A",
  "difficulty": "{difficulty}",
  "explanation_zh": "动能公式：Ek = ½mv² = ½×2×5² = 25 J。选项B(10J)是mv的值，选项C(50J)是mv²，选项D(20J)是m×v的错误计算。",
  "explanation_py": "dòng néng gōng shì: Ek = ½mv² = ½×2×5² = 25 J",
  "explanation_en": "Kinetic energy formula: Ek = ½mv² = ½×2×5² = 25 J. Option B(10J) is mv, Option C(50J) is mv², Option D(20J) is incorrect."
}}

Contoh format yang BENAR untuk soal konseptual:
{{
  "question_zh": "下列哪种气体能使澄清石灰水变浑浊？",
  "question_py": "xià liè nǎ zhǒng qì tǐ néng shǐ chéng qīng shí huī shuǐ biàn hún zhuó?",
  "question_en": "Which of the following gases can turn clear limewater turbid?",
  "opt_a_zh": "二氧化碳",
  "opt_a_py": "èr yǎng huà tàn",
  "opt_a_en": "Carbon dioxide",
  "opt_b_zh": "氧气",
  "opt_b_py": "yǎng qì",
  "opt_b_en": "Oxygen",
  "opt_c_zh": "氮气",
  "opt_c_py": "dàn qì",
  "opt_c_en": "Nitrogen",
  "opt_d_zh": "氢气",
  "opt_d_py": "qīng qì",
  "opt_d_en": "Hydrogen",
  "answer": "A",
  "difficulty": "{difficulty}",
  "explanation_zh": "CO₂与Ca(OH)₂反应生成CaCO₃白色沉淀，使石灰水变浑浊。O₂、N₂、H₂均不与石灰水反应。",
  "explanation_py": "CO₂ yǔ Ca(OH)₂ fǎn yìng shēng chéng CaCO₃ bái sè chén diàn, shǐ shí huī shuǐ biàn hún zhuó.",
  "explanation_en": "CO₂ reacts with Ca(OH)₂ to form CaCO₃ white precipitate, making limewater turbid. O₂, N₂, H₂ do not react with limewater."
}}

Sekarang buat {num_questions} soal tentang: {subtopic}
Return sebagai JSON array: [{{...}}, {{...}}]"""


def call_anthropic(subject: str, topic: str, subtopic: str, difficulty: str, num_questions: int = 1) -> list:
    prompt = build_prompt(subject, topic, subtopic, difficulty, num_questions)

    try:
        resp = requests.post(
            "https://api.anthropic.com/v1/messages",
            headers=ANTHROPIC_HEADERS,
            json={
                "model": "claude-haiku-4-5-20251001",
                "max_tokens": 3000,
                "messages": [{"role": "user", "content": prompt}]
            },
            timeout=60
        )

        if resp.status_code != 200:
            print(f"  API Error: {resp.status_code} — {resp.text[:200]}")
            return []

        text = resp.json()["content"][0]["text"].strip()

        # Clean JSON
        if "```json" in text:
            text = text.split("```json")[1].split("```")[0].strip()
        elif "```" in text:
            text = text.split("```")[1].split("```")[0].strip()

        # Find JSON array or object
        if text.startswith('['):
            result = json.loads(text)
            return result if isinstance(result, list) else [result]
        elif text.startswith('{'):
            return [json.loads(text)]
        else:
            start = text.find('[')
            if start >= 0:
                end = text.rfind(']') + 1
                return json.loads(text[start:end])
            start = text.find('{')
            if start >= 0:
                end = text.rfind('}') + 1
                return [json.loads(text[start:end])]

        return []

    except json.JSONDecodeError as e:
        print(f"  JSON parse error: {e}")
        print(f"  Raw: {text[:300]}")
        return []
    except Exception as e:
        print(f"  Error: {e}")
        return []


def main():
    print("=" * 60)
    print("TEST GENERATE v2 — 3 soal saja")
    print("Validasi diperbaiki untuk opsi numerik")
    print("=" * 60)

    test_cases = [
        ("Physics", "Modern Physics", "Photoelectric Effect calculation", "Medium"),
        ("Chemistry", "Chemical Experiments and Applications", "Gas preparation and identification in lab", "Easy"),
        ("Mathematics", "Sets and Inequalities", "Solving quadratic inequalities", "Medium"),
    ]

    all_passed = True

    for i, (subject, topic, subtopic, difficulty) in enumerate(test_cases, 1):
        print(f"\n[Test {i}/3] {subject} — {subtopic} ({difficulty})")
        print("  Calling Anthropic API...", end="", flush=True)

        questions = call_anthropic(subject, topic, subtopic, difficulty, 1)

        if not questions:
            print(" FAILED — API tidak return data")
            all_passed = False
            continue

        print(f" OK ({len(questions)} soal)")

        for j, q in enumerate(questions):
            q['subject'] = subject
            q['topic'] = topic

            valid, reason = validate_question(q)

            if not valid:
                print(f"  ❌ VALIDASI GAGAL: {reason}")
                all_passed = False
            else:
                print(f"  ✅ VALIDASI PASSED")
                print(f"  ZH : {q['question_zh'][:70]}")
                print(f"  PY : {q['question_py'][:70]}")
                print(f"  EN : {q['question_en'][:70]}")
                print(f"  Jawaban: {q['answer']} | Difficulty: {q['difficulty']}")
                print(f"  Opsi ZH: {q['opt_a_zh']} | {q['opt_b_zh']} | {q['opt_c_zh']} | {q['opt_d_zh']}")
                print(f"  Opsi EN: {q['opt_a_en']} | {q['opt_b_en']} | {q['opt_c_en']} | {q['opt_d_en']}")
                print(f"  Expl ZH: {q['explanation_zh'][:80]}")
                print(f"  Expl EN: {q['explanation_en'][:80]}")

    print("\n" + "=" * 60)
    if all_passed:
        print("✅ SEMUA TEST PASSED — Aman untuk full run!")
    else:
        print("❌ ADA TEST GAGAL — Laporkan hasilnya!")


if __name__ == "__main__":
    main()
