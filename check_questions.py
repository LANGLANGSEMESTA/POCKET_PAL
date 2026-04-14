"""
check_questions.py — Otomatis deteksi soal bermasalah
Cek semua 886 soal baru tanpa pakai Anthropic API
Hapus yang bermasalah, simpan yang bagus

python check_questions.py
"""

import requests
import json
import re

SUPABASE_URL = "https://fcptvhbgrvnopcvcvrwm.supabase.co"
SUPABASE_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImZjcHR2aGJncnZub3BjdmN2cndtIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc3Mzc4NzQ0NCwiZXhwIjoyMDg5MzYzNDQ0fQ.b-H6QY-mZo2jDpqC7ddx-1DWea7RwZlcXMio-R74weU"

HEADERS = {
    "apikey": SUPABASE_KEY,
    "Authorization": f"Bearer {SUPABASE_KEY}",
    "Content-Type": "application/json",
}

# ============================================================
# DETEKSI MASALAH — tanpa AI, murni rule-based
# ============================================================

def has_chinese(text: str) -> bool:
    return bool(re.search(r'[\u4e00-\u9fff]', text))

def has_pinyin_tones(text: str) -> bool:
    return any(c in text for c in 'āáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ')

def has_latin(text: str) -> bool:
    return bool(re.search(r'[a-zA-Z]{2,}', text))

def is_truncated(text: str) -> bool:
    """Deteksi teks terpotong di tengah."""
    if not text:
        return True
    text = text.strip()
    # Terpotong kalau berakhir dengan angka, operator, atau kata tidak lengkap
    truncation_signs = [
        text.endswith('...'),
        len(text) > 10 and text[-1] in '=+×÷/（(，,、：:',
        # Kalimat China tidak selesai (tidak diakhiri tanda baca)
        has_chinese(text) and text[-1] not in '。！？」』）)…',
        # Kalimat English tidak selesai
        has_latin(text) and not has_chinese(text) and text[-1] not in '.!?)',
    ]
    return any(truncation_signs)

def check_answer_in_explanation(q: dict) -> bool:
    """
    Cek apakah answer key konsisten dengan explanation.
    Deteksi inkonsistensi sederhana:
    - Explanation menyebut opsi berbeda sebagai benar
    """
    answer = q.get('answer', '')
    expl_zh = q.get('explanation_zh', '')
    expl_en = q.get('explanation_en', '')

    if not answer or not expl_zh:
        return False  # tidak bisa cek

    # Kalau explanation menyebut opsi lain sebagai "正确" atau "correct"
    other_options = [o for o in ['A', 'B', 'C', 'D'] if o != answer]

    # Pola bahaya: "选项X正确" atau "Option X is correct" untuk opsi yang bukan answer
    for opt in other_options:
        # China
        danger_zh = [
            f"选项{opt}正确",
            f"答案是{opt}",
            f"正确答案是{opt}",
            f"应选{opt}",
        ]
        for pattern in danger_zh:
            if pattern in expl_zh:
                return True  # inkonsisten!

        # English
        danger_en = [
            f"option {opt} is correct",
            f"answer is {opt}",
            f"correct answer is {opt}",
            f"therefore {opt}",
        ]
        for pattern in danger_en:
            if pattern.lower() in expl_en.lower():
                return True  # inkonsisten!

    return False  # aman

def detect_problems(q: dict) -> list:
    """
    Deteksi semua masalah dalam satu soal.
    Return list of problem descriptions, kosong = aman.
    """
    problems = []

    # 1. Field kosong
    required = ['question_zh', 'question_py', 'question_en',
                 'opt_a_zh', 'opt_b_zh', 'opt_c_zh', 'opt_d_zh',
                 'answer', 'explanation_zh', 'explanation_en']
    for f in required:
        if not q.get(f) or not str(q[f]).strip():
            problems.append(f"Field kosong: {f}")

    if problems:  # kalau ada field kosong, stop cek lebih lanjut
        return problems

    # 2. Answer tidak valid
    if q['answer'] not in ['A', 'B', 'C', 'D']:
        problems.append(f"Answer tidak valid: {q['answer']}")

    # 3. question_zh tidak ada Chinese
    if not has_chinese(q['question_zh']):
        problems.append("question_zh tidak ada Chinese")

    # 4. question_py masih Chinese (bukan pinyin)
    if has_chinese(q['question_py']) and not has_pinyin_tones(q['question_py']):
        problems.append("question_py masih Chinese bukan pinyin")

    # 5. question_en tidak ada English
    if not has_latin(q['question_en']):
        problems.append("question_en tidak ada English")

    # 6. question_zh == question_en (copy paste)
    if q['question_zh'] == q['question_en']:
        problems.append("question_zh == question_en")

    # 7. Opsi duplikat
    opts_zh = [q.get(f'opt_{o}_zh', '') for o in ['a','b','c','d']]
    if len(set(opts_zh)) < 4:
        problems.append(f"Opsi zh duplikat: {opts_zh}")

    # 8. Explanation terpotong
    if is_truncated(q.get('explanation_zh', '')):
        problems.append("explanation_zh terpotong/tidak selesai")
    if is_truncated(q.get('explanation_en', '')):
        problems.append("explanation_en terpotong/tidak selesai")

    # 9. Answer tidak konsisten dengan explanation
    if check_answer_in_explanation(q):
        problems.append(f"Answer {q['answer']} tidak konsisten dengan explanation")

    return problems


# ============================================================
# FETCH SEMUA SOAL BARU
# ============================================================

def fetch_all_new_questions() -> list:
    all_q = []
    page_size = 500
    offset = 0

    print("Fetching semua soal baru...", end="", flush=True)

    while True:
        try:
            resp = requests.get(
                f"{SUPABASE_URL}/rest/v1/question_bank",
                headers={**HEADERS, "Range": f"{offset}-{offset+page_size-1}"},
                params={
                    "select": "id,subject,topic,difficulty,question_zh,question_py,question_en,opt_a_zh,opt_a_py,opt_a_en,opt_b_zh,opt_b_py,opt_b_en,opt_c_zh,opt_c_py,opt_c_en,opt_d_zh,opt_d_py,opt_d_en,answer,explanation_zh,explanation_py,explanation_en",
                    "id": "gt.130003",
                    "is_active": "eq.true",
                    "order": "id.asc"
                },
                timeout=30
            )
            data = resp.json()
            if not data or not isinstance(data, list):
                break
            all_q.extend(data)
            print(".", end="", flush=True)
            if len(data) < page_size:
                break
            offset += page_size
        except Exception as e:
            print(f"\nError fetch: {e}")
            break

    print(f" {len(all_q)} soal")
    return all_q


def deactivate_questions(ids: list) -> int:
    """Deactivate soal bermasalah (is_active=false, tidak hapus permanen)."""
    if not ids:
        return 0

    deleted = 0
    batch_size = 100

    for i in range(0, len(ids), batch_size):
        batch = ids[i:i+batch_size]
        id_list = ",".join(str(id) for id in batch)
        try:
            resp = requests.patch(
                f"{SUPABASE_URL}/rest/v1/question_bank",
                headers={**HEADERS, "Prefer": "return=minimal"},
                params={"id": f"in.({id_list})"},
                json={"is_active": False},
                timeout=30
            )
            if resp.status_code in (200, 204):
                deleted += len(batch)
        except Exception as e:
            print(f"Error deactivate batch: {e}")

    return deleted


# ============================================================
# MAIN
# ============================================================

def main():
    print("=" * 65)
    print("CSCA — Auto Quality Check")
    print("Deteksi soal bermasalah tanpa Anthropic API")
    print("=" * 65)

    # Fetch semua soal baru
    questions = fetch_all_new_questions()

    if not questions:
        print("Tidak ada soal baru ditemukan!")
        return

    print(f"\nMemeriksa {len(questions)} soal...")

    # Cek setiap soal
    good = []
    bad = []
    problem_details = []

    for q in questions:
        problems = detect_problems(q)
        if problems:
            bad.append(q['id'])
            problem_details.append({
                'id': q['id'],
                'subject': q.get('subject'),
                'topic': q.get('topic'),
                'difficulty': q.get('difficulty'),
                'problems': problems,
                'q_zh': q.get('question_zh', '')[:60]
            })
        else:
            good.append(q['id'])

    # Report
    print(f"\n{'='*65}")
    print(f"HASIL PEMERIKSAAN:")
    print(f"  ✅ Soal bagus  : {len(good)}")
    print(f"  ❌ Soal bermasalah: {len(bad)}")
    print(f"  Error rate    : {len(bad)/len(questions)*100:.1f}%")

    if problem_details:
        print(f"\nDetail soal bermasalah:")
        for p in problem_details[:20]:  # tampilkan max 20
            print(f"  id={p['id']} | {p['subject']} | {p['difficulty']}")
            print(f"    Q: {p['q_zh']}")
            for prob in p['problems']:
                print(f"    ⚠ {prob}")

        if len(problem_details) > 20:
            print(f"  ... dan {len(problem_details)-20} soal bermasalah lainnya")

        # Simpan detail ke file
        with open('problem_questions.json', 'w', encoding='utf-8') as f:
            json.dump(problem_details, f, ensure_ascii=False, indent=2)
        print(f"\nDetail lengkap disimpan ke: problem_questions.json")

    # Tanya konfirmasi sebelum deactivate
    if bad:
        print(f"\n{'='*65}")
        confirm = input(f"Deactivate {len(bad)} soal bermasalah? (y/n): ")
        if confirm.lower() == 'y':
            deactivated = deactivate_questions(bad)
            print(f"✅ {deactivated} soal di-deactivate")
            print(f"✅ {len(good)} soal bagus tetap aktif")
        else:
            print("Skip deactivate.")
    else:
        print("\n✅ Semua soal bagus! Tidak ada yang perlu dihapus.")

    print(f"\nCek akhir di Supabase:")
    print("SELECT subject, topic, difficulty, COUNT(*) FROM question_bank WHERE is_active=true AND id > 130003 GROUP BY subject, topic, difficulty ORDER BY subject, topic, difficulty;")


if __name__ == "__main__":
    main()
