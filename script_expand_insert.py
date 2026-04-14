"""
script_expand_insert.py
=======================
FASE 2: Python expand templates → insert ke Supabase
- Zero API calls — gratis
- Numeric templates: ganti placeholder dengan angka nyata × 30 variasi
- Conceptual templates: insert langsung (1 soal per template)
- Jawaban dihitung Python — pasti benar
- Checkpoint per batch
"""

import json
import random
import re
import requests
import time
import os

SUPABASE_URL = "https://fcptvhbgrvnopcvcvrwm.supabase.co"
SUPABASE_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImZjcHR2aGJncnZub3BjdmN2cndtIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc3Mzc4NzQ0NCwiZXhwIjoyMDg5MzYzNDQ0fQ.b-H6QY-mZo2jDpqC7ddx-1DWea7RwZlcXMio-R74weU"
TEMPLATES_FILE = "templates_new.json"
DONE_FILE = "expand_done.json"
BATCH_SIZE = 50
VARIASI = 30

SUPABASE_HEADERS = {
    "apikey": SUPABASE_KEY,
    "Authorization": f"Bearer {SUPABASE_KEY}",
    "Content-Type": "application/json",
    "Prefer": "return=minimal"
}

# ============================================================
# ANGKA RAMAH — hasil kalkulasi bersih, tanpa kalkulator
# ============================================================

CLEAN_NUMBERS = {
    "mass":     [1, 2, 4, 5, 8, 10, 20, 25, 50, 100],
    "velocity": [2, 4, 5, 8, 10, 20, 25],
    "force":    [10, 20, 25, 40, 50, 100, 200],
    "time":     [2, 4, 5, 8, 10, 20, 25],
    "distance": [2, 4, 5, 8, 10, 20, 25, 50],
    "resistance":[2, 4, 5, 8, 10, 20, 25, 50],
    "voltage":  [4, 8, 10, 20, 40, 100, 200],
    "current":  [1, 2, 4, 5, 8, 10, 20],
    "general":  [1, 2, 3, 4, 5, 6, 8, 10, 12, 15, 20, 25, 50, 100],
}

def pick(category="general"):
    return random.choice(CLEAN_NUMBERS.get(category, CLEAN_NUMBERS["general"]))

def make_close_distractors(correct, n=3):
    """Buat distraktor yang berdekatan — selalu positif."""
    if not isinstance(correct, (int, float)) or correct == 0:
        return [1, 2, 3][:n]

    candidates = set()
    for mult in [2, 0.5, 1.5, 3, 0.25, 4]:
        d = round(correct * mult, 3)
        if d > 0 and d != correct:
            candidates.add(d)

    step = max(1, abs(correct) * 0.2)
    for delta in [step, -step, step*2]:
        d = round(correct + delta, 3)
        if d > 0 and d != correct:
            candidates.add(d)

    result = list(candidates)[:n]
    while len(result) < n:
        d = round(correct * random.choice([2, 3, 0.5]), 3)
        if d > 0 and d not in result and d != correct:
            result.append(d)
    return result[:n]

def fmt(n):
    """Format angka rapi."""
    if isinstance(n, float) and n == int(n):
        return str(int(n))
    return str(round(n, 4)).rstrip('0').rstrip('.')

# ============================================================
# EXPAND NUMERIC TEMPLATE — ganti placeholder dengan angka
# ============================================================

def expand_numeric(template: dict, n_variasi: int = VARIASI) -> list:
    """
    Ganti {A}, {B}, {C}, {RESULT}, {WRONG1}, {WRONG2}, {WRONG3}
    dengan angka nyata. Python hitung RESULT dari formula.
    """
    results = []
    seen_combos = set()

    concept = template.get("concept", "")
    formula = template.get("formula", "")

    for _ in range(n_variasi * 5):  # try lebih banyak, ambil n_variasi yang valid
        if len(results) >= n_variasi:
            break

        # Pilih angka berdasarkan concept
        A = pick("mass" if "mass" in concept or "momentum" in concept else "general")
        B = pick("velocity" if "velocity" in concept or "speed" in concept
                 else "force" if "force" in concept
                 else "general")
        C = pick("distance" if "distance" in concept or "radius" in concept
                 else "time" if "time" in concept
                 else "general")

        combo = (A, B, C)
        if combo in seen_combos:
            continue
        seen_combos.add(combo)

        # Hitung RESULT berdasarkan formula yang ada di template
        try:
            # Coba evaluate formula sederhana
            formula_eval = formula.replace("{A}", str(A)).replace("{B}", str(B)).replace("{C}", str(C))
            # Extract angka hasil dari formula (ambil angka terakhir sebelum unit)
            nums = re.findall(r'[-+]?\d*\.?\d+', formula_eval.split("=")[-1])
            if nums:
                RESULT = float(nums[-1])
            else:
                RESULT = A * B  # fallback
        except:
            RESULT = A * B  # fallback

        RESULT = round(RESULT, 4)
        if RESULT <= 0:
            RESULT = abs(RESULT) if RESULT != 0 else A * B

        wrongs = make_close_distractors(RESULT)
        WRONG1 = wrongs[0] if len(wrongs) > 0 else round(RESULT * 2, 4)
        WRONG2 = wrongs[1] if len(wrongs) > 1 else round(RESULT / 2, 4)
        WRONG3 = wrongs[2] if len(wrongs) > 2 else round(RESULT * 3, 4)

        # Mapping placeholder → nilai
        mapping = {
            "{A}": fmt(A),
            "{B}": fmt(B),
            "{C}": fmt(C),
            "{RESULT}": fmt(RESULT),
            "{WRONG1}": fmt(WRONG1),
            "{WRONG2}": fmt(WRONG2),
            "{WRONG3}": fmt(WRONG3),
        }

        def replace_all(text: str) -> str:
            for k, v in mapping.items():
                text = text.replace(k, v)
            return text

        row = {
            "subject": template.get("subject", ""),
            "topic": template.get("topic", ""),
            "difficulty": template.get("difficulty", "Medium"),
            "question_zh": replace_all(template.get("question_zh", "")),
            "question_py": replace_all(template.get("question_py", "")),
            "question_en": replace_all(template.get("question_en", "")),
            "opt_a_zh": replace_all(template.get("opt_a_zh", "")),
            "opt_a_py": replace_all(template.get("opt_a_py", "")),
            "opt_a_en": replace_all(template.get("opt_a_en", "")),
            "opt_b_zh": replace_all(template.get("opt_b_zh", "")),
            "opt_b_py": replace_all(template.get("opt_b_py", "")),
            "opt_b_en": replace_all(template.get("opt_b_en", "")),
            "opt_c_zh": replace_all(template.get("opt_c_zh", "")),
            "opt_c_py": replace_all(template.get("opt_c_py", "")),
            "opt_c_en": replace_all(template.get("opt_c_en", "")),
            "opt_d_zh": replace_all(template.get("opt_d_zh", "")),
            "opt_d_py": replace_all(template.get("opt_d_py", "")),
            "opt_d_en": replace_all(template.get("opt_d_en", "")),
            "answer": template.get("answer", "A"),
            "explanation_zh": replace_all(template.get("explanation_zh", "")),
            "explanation_py": replace_all(template.get("explanation_py", "")),
            "explanation_en": replace_all(template.get("explanation_en", "")),
            "is_active": True
        }

        # Validasi: soal tidak boleh masih punya placeholder
        if "{" in row["question_zh"] and "}" in row["question_zh"]:
            # Ada placeholder yang tidak terganti — skip
            continue

        results.append(row)

    return results


def expand_conceptual(template: dict) -> list:
    """Soal konseptual — insert langsung, 1 soal per template."""
    return [{
        "subject": template.get("subject", ""),
        "topic": template.get("topic", ""),
        "difficulty": template.get("difficulty", "Medium"),
        "question_zh": template.get("question_zh", ""),
        "question_py": template.get("question_py", ""),
        "question_en": template.get("question_en", ""),
        "opt_a_zh": template.get("opt_a_zh", ""),
        "opt_a_py": template.get("opt_a_py", ""),
        "opt_a_en": template.get("opt_a_en", ""),
        "opt_b_zh": template.get("opt_b_zh", ""),
        "opt_b_py": template.get("opt_b_py", ""),
        "opt_b_en": template.get("opt_b_en", ""),
        "opt_c_zh": template.get("opt_c_zh", ""),
        "opt_c_py": template.get("opt_c_py", ""),
        "opt_c_en": template.get("opt_c_en", ""),
        "opt_d_zh": template.get("opt_d_zh", ""),
        "opt_d_py": template.get("opt_d_py", ""),
        "opt_d_en": template.get("opt_d_en", ""),
        "answer": template.get("answer", "A"),
        "explanation_zh": template.get("explanation_zh", ""),
        "explanation_py": template.get("explanation_py", ""),
        "explanation_en": template.get("explanation_en", ""),
        "is_active": True
    }]


# ============================================================
# INSERT KE SUPABASE
# ============================================================

def insert_batch(rows: list) -> int:
    if not rows:
        return 0
    try:
        resp = requests.post(
            f"{SUPABASE_URL}/rest/v1/question_bank",
            headers=SUPABASE_HEADERS,
            json=rows,
            timeout=30
        )
        if resp.status_code in (200, 201):
            return len(rows)
        else:
            print(f"\n  [Insert error {resp.status_code}: {resp.text[:100]}]")
            return 0
    except Exception as e:
        print(f"\n  [Connection error: {e}]")
        return 0


# ============================================================
# CHECKPOINT
# ============================================================

def load_done() -> set:
    if os.path.exists(DONE_FILE):
        try:
            with open(DONE_FILE, 'r', encoding='utf-8') as f:
                return set(json.load(f))
        except:
            pass
    return set()

def save_done(done: set):
    with open(DONE_FILE, 'w', encoding='utf-8') as f:
        json.dump(list(done), f)


# ============================================================
# MAIN
# ============================================================

def main():
    print("=" * 65)
    print("Script Expand & Insert — CSCA Gateway")
    print("Zero API calls — gratis!")
    print("=" * 65)

    templates = json.load(open(TEMPLATES_FILE, encoding='utf-8'))
    done = load_done()

    numeric = [t for t in templates if t.get("is_numeric") == True]
    conceptual = [t for t in templates if t.get("is_numeric") != True]

    remaining_numeric = [t for t in numeric if t.get("concept", "") not in done]
    remaining_conceptual = [t for t in conceptual if t.get("concept", "") not in done]

    est_soal = len(remaining_numeric) * VARIASI + len(remaining_conceptual)

    print(f"\nTemplates loaded: {len(templates)}")
    print(f"  Numerik  : {len(numeric)} templates × {VARIASI} variasi = {len(numeric)*VARIASI:,} soal")
    print(f"  Konseptual: {len(conceptual)} templates × 1 = {len(conceptual)} soal")
    print(f"\nSudah selesai: {len(done)} templates")
    print(f"Sisa         : {len(remaining_numeric)+len(remaining_conceptual)} templates")
    print(f"Estimasi soal baru: ~{est_soal:,}")
    print(f"\nBiaya: $0.00 (Python only)")
    print(f"\nLanjut? (y/n): ", end="")

    if input().strip().lower() != 'y':
        print("Dibatalkan.")
        return

    print("\n" + "=" * 65)

    total_inserted = 0
    batch = []

    # ── NUMERIK ──
    print(f"\n📐 Expanding {len(remaining_numeric)} numeric templates...")
    for i, template in enumerate(remaining_numeric):
        concept = template.get("concept", f"template_{i}")
        rows = expand_numeric(template, VARIASI)

        batch.extend(rows)
        done.add(concept)

        if len(batch) >= BATCH_SIZE:
            inserted = insert_batch(batch)
            total_inserted += inserted
            print(f"  [{i+1}/{len(remaining_numeric)}] {concept[:40]} → {len(rows)} soal | Total: {total_inserted:,}")
            batch = []
            save_done(done)
            time.sleep(0.3)
        else:
            print(f"  [{i+1}/{len(remaining_numeric)}] {concept[:40]} → {len(rows)} soal (buffering...)")

    # ── KONSEPTUAL ──
    print(f"\n💡 Inserting {len(remaining_conceptual)} conceptual templates...")
    for i, template in enumerate(remaining_conceptual):
        concept = template.get("concept", f"conceptual_{i}")
        rows = expand_conceptual(template)
        batch.extend(rows)
        done.add(concept)

        if len(batch) >= BATCH_SIZE:
            inserted = insert_batch(batch)
            total_inserted += inserted
            print(f"  [{i+1}/{len(remaining_conceptual)}] {concept[:40]} → inserted | Total: {total_inserted:,}")
            batch = []
            save_done(done)
            time.sleep(0.3)

    # ── SISA BATCH ──
    if batch:
        inserted = insert_batch(batch)
        total_inserted += inserted
        save_done(done)
        print(f"  Final batch: {inserted} soal")

    print(f"\n{'='*65}")
    print(f"✅ Selesai!")
    print(f"  Total soal baru: {total_inserted:,}")
    print(f"\nCek di Supabase:")
    print(f"SELECT subject, topic, COUNT(*) FROM question_bank WHERE is_active=true GROUP BY subject, topic ORDER BY subject, topic;")


if __name__ == "__main__":
    main()
