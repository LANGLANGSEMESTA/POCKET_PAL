"""
phase2.py - Expand Template DeepSeek ke Supabase
=================================================
Cara pakai:
1. Ganti SUPABASE_URL dan SUPABASE_KEY di bawah
2. python phase2.py
"""

import json
import random
import time
import requests

# ============================================================
# GANTI DUA BARIS INI SAJA
# ============================================================
SUPABASE_URL = "https://fcptvhbgrvnopcvcvrwm.supabase.co"
SUPABASE_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImZjcHR2aGJncnZub3BjdmN2cndtIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc3Mzc4NzQ0NCwiZXhwIjoyMDg5MzYzNDQ0fQ.b-H6QY-mZo2jDpqC7ddx-1DWea7RwZlcXMio-R74weU"
# ============================================================

TEMPLATES_FILE = "templates_deepseek_3tier.json"
VARIASI = 30
BATCH = 25

DIFFICULTY = {"Basic": "Easy", "basic": "Easy", "Medium": "Medium", "medium": "Medium", "Hard": "Hard", "hard": "Hard"}

def ganti(text, values):
    if not text:
        return ""
    for k, v in values.items():
        text = text.replace("{"+k+"}", str(v))
    return text

def generate_values(t):
    a = round(random.uniform(1, 100), 1)
    b = round(random.uniform(5, 200), 1)
    c = round(random.uniform(1, 50), 1)
    result = round(a * b, 2)
    return {
        "A": a, "B": b, "C": c,
        "RESULT": result,
        "WRONG1": round(result * 0.6, 2),
        "WRONG2": round(result * 1.4, 2),
        "WRONG3": round(result * 2.0, 2)
    }

def insert_batch(soal_list):
    url = f"{SUPABASE_URL}/rest/v1/question_bank"
    headers = {
        "apikey": SUPABASE_KEY,
        "Authorization": f"Bearer {SUPABASE_KEY}",
        "Content-Type": "application/json"
    }
    clean = []
    for s in soal_list:
        clean.append({
            "subject": s.get("subject", ""),
            "topic": s.get("topic", ""),
            "difficulty": DIFFICULTY.get(s.get("difficulty", "Medium"), "Medium"),
            "question_zh": s.get("question_zh", ""),
            "question_py": s.get("question_py", ""),
            "question_en": s.get("question_en", ""),
            "opt_a_zh": s.get("opt_a_zh", ""),
            "opt_a_py": s.get("opt_a_py", ""),
            "opt_a_en": s.get("opt_a_en", ""),
            "opt_b_zh": s.get("opt_b_zh", ""),
            "opt_b_py": s.get("opt_b_py", ""),
            "opt_b_en": s.get("opt_b_en", ""),
            "opt_c_zh": s.get("opt_c_zh", ""),
            "opt_c_py": s.get("opt_c_py", ""),
            "opt_c_en": s.get("opt_c_en", ""),
            "opt_d_zh": s.get("opt_d_zh", ""),
            "opt_d_py": s.get("opt_d_py", ""),
            "opt_d_en": s.get("opt_d_en", ""),
            "answer": s.get("answer", "A"),
            "explanation_zh": s.get("explanation_zh", ""),
            "explanation_py": s.get("explanation_py", ""),
            "explanation_en": s.get("explanation_en", ""),
            "source": "deepseek",
            "is_active": True
        })
    try:
        r = requests.post(url, headers=headers, json=clean, timeout=60)
        return r.status_code in [200, 201], len(clean)
    except Exception as e:
        return False, str(e)

print("=" * 60)
print("PHASE 2 - Expand Template DeepSeek")
print("=" * 60)

with open(TEMPLATES_FILE, 'r', encoding='utf-8') as f:
    templates = json.load(f)

print(f"\nTemplate: {len(templates)}")
print(f"Target soal: {len(templates) * VARIASI}")

batch = []
total_inserted = 0
all_soal = []

for i, t in enumerate(templates):
    print(f"\n[{i+1}/{len(templates)}] {t.get('concept', '')[:40]}... [{DIFFICULTY.get(t.get('difficulty', 'Medium'), 'Medium')}]")
    
    for _ in range(VARIASI):
        v = generate_values(t)
        soal = t.copy()
        soal["question_zh"] = ganti(soal.get("question_zh", ""), v)
        soal["question_py"] = ganti(soal.get("question_py", ""), v)
        soal["question_en"] = ganti(soal.get("question_en", ""), v)
        for opt in ["a","b","c","d"]:
            soal[f"opt_{opt}_zh"] = ganti(soal.get(f"opt_{opt}_zh", ""), v)
            soal[f"opt_{opt}_py"] = ganti(soal.get(f"opt_{opt}_py", ""), v)
            soal[f"opt_{opt}_en"] = ganti(soal.get(f"opt_{opt}_en", ""), v)
        soal["explanation_zh"] = ganti(soal.get("explanation_zh", ""), v)
        soal["explanation_py"] = ganti(soal.get("explanation_py", ""), v)
        soal["explanation_en"] = ganti(soal.get("explanation_en", ""), v)
        batch.append(soal)
        all_soal.append(soal)
    
    if len(batch) >= BATCH:
        ok, result = insert_batch(batch)
        if ok:
            total_inserted += result
            print(f"  ✅ Insert {result} (Total: {total_inserted})")
        else:
            print(f"  ❌ Gagal: {result}")
        batch = []
        time.sleep(1)

if batch:
    ok, result = insert_batch(batch)
    if ok:
        total_inserted += result
        print(f"\n✅ Final: {result} soal")

with open("soal_hasil.json", "w", encoding="utf-8") as f:
    json.dump(all_soal, f, ensure_ascii=False, indent=2)

print(f"\nSELESAI! Total inserted: {total_inserted}")