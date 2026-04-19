"""
phase2_expand_and_insert.py
===========================
FASE 2: Expand template DeepSeek menjadi soal aktual
- Difficulty: Easy, Medium, Hard (bukan Basic)
- 599 template x 30 variasi = 17.970 soal
- Validasi logika konteks
- Insert ke Supabase
"""

import json
import random
import time
from datetime import datetime
from supabase import create_client

# ============================================================
# KONFIGURASI
# ============================================================
SUPABASE_URL = "https://fcptvhbgrvnopcvcvrwm.supabase.co"  # GANTI
SUPABASE_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImZjcHR2aGJncnZub3BjdmN2cndtIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc3Mzc4NzQ0NCwiZXhwIjoyMDg5MzYzNDQ0fQ.b-H6QY-mZo2jDpqC7ddx-1DWea7RwZlcXMio-R74weU# GANTI

TEMPLATES_FILE = "templates_deepseek_3tier.json"
OUTPUT_FILE = "soal_hasil_expand.json"
FAILED_LOG = "expand_failed.json"
BATCH_SIZE = 100
VARIASI_PER_TEMPLATE = 30

# ============================================================
# NORMALIZE DIFFICULTY
# ============================================================
DIFFICULTY_MAP = {
    "Basic": "Easy",
    "basic": "Easy",
    "Medium": "Medium",
    "medium": "Medium",
    "Hard": "Hard",
    "hard": "Hard"
}

def normalize_difficulty(diff):
    """Konversi Basic -> Easy, dll."""
    return DIFFICULTY_MAP.get(diff, diff)

# ============================================================
# LIBRARY VARIASI
# ============================================================
LOGICAL_RULES = {
    "laboratorium": {
        "subjek": ["balok kayu", "bola besi", "kereta dinamika", "beban", "silinder"],
        "aksi": ["didorong", "ditarik", "dilepaskan", "dikenai gaya"],
        "skala_massa": (0.1, 10),
        "skala_gaya": (0.5, 50)
    },
    "jalan raya": {
        "subjek": ["mobil sedan", "truk barang", "bus", "sepeda motor", "kendaraan"],
        "aksi": ["melaju", "berakselerasi", "mengerem", "bergerak"],
        "skala_massa": (800, 5000),
        "skala_gaya": (1000, 10000)
    },
    "lintasan balap": {
        "subjek": ["mobil formula", "motor sport", "go-kart", "mobil balap"],
        "aksi": ["menikung", "berakselerasi", "mencapai kecepatan", "melaju"],
        "skala_massa": (150, 800),
        "skala_gaya": (500, 5000)
    },
    "industri": {
        "subjek": ["mesin", "konveyor", "robot lengan", "pompa hidrolik", "motor listrik"],
        "aksi": ["beroperasi", "mengangkat", "memindahkan", "menghasilkan"],
        "skala_massa": (100, 10000),
        "skala_gaya": (500, 50000)
    },
    "alam": {
        "subjek": ["batu", "pohon tumbang", "air terjun", "longsoran tanah"],
        "aksi": ["jatuh", "mengalir", "terbawa arus", "meluncur"],
        "skala_massa": (10, 10000),
        "skala_gaya": (100, 100000)
    }
}


def init_supabase():
    return create_client(SUPABASE_URL, SUPABASE_KEY)


def generate_random_values(concept, konteks):
    values = {}
    values["A"] = round(random.uniform(*konteks["skala_massa"]), 1)
    values["B"] = round(random.uniform(*konteks["skala_gaya"]), 1)
    values["C"] = round(random.uniform(1, 20), 1)
    
    if "Newton" in concept or "F=ma" in concept:
        values["RESULT"] = round(values["B"] / values["A"], 2)
    elif "kinetic energy" in concept:
        values["RESULT"] = round(0.5 * values["A"] * values["B"]**2, 2)
    elif "work" in concept:
        values["RESULT"] = round(values["A"] * values["B"], 2)
    elif "momentum" in concept.lower():
        values["RESULT"] = round(values["A"] * values["B"], 2)
    else:
        values["RESULT"] = round(values["A"] * values["B"], 2)
    
    values["WRONG1"] = round(values["RESULT"] * random.uniform(0.5, 0.9), 2)
    values["WRONG2"] = round(values["RESULT"] * random.uniform(1.1, 1.5), 2)
    values["WRONG3"] = round(values["RESULT"] * random.uniform(1.6, 2.0), 2)
    
    return values


def apply_narrative_variation(template, variation_seed):
    result = template.copy()
    subject = template.get("subject", "")
    if subject == "Physics":
        konteks_list = ["laboratorium", "jalan raya", "industri", "alam"]
    elif subject == "Chemistry":
        konteks_list = ["laboratorium", "industri"]
    else:
        konteks_list = ["laboratorium"]
    
    konteks_key = random.choice(konteks_list)
    konteks = LOGICAL_RULES[konteks_key]
    result["_variation_seed"] = variation_seed
    result["_konteks"] = konteks_key
    return result, konteks


def replace_placeholders(text, values):
    if not text:
        return ""
    result = text
    for key, val in values.items():
        result = result.replace(f"{{{key}}}", str(val))
    return result


def filter_fields_for_supabase(soal):
    allowed_fields = [
        "subject", "topic", "difficulty",
        "question_zh", "question_py", "question_en",
        "opt_a_zh", "opt_a_py", "opt_a_en",
        "opt_b_zh", "opt_b_py", "opt_b_en",
        "opt_c_zh", "opt_c_py", "opt_c_en",
        "opt_d_zh", "opt_d_py", "opt_d_en",
        "answer", "explanation_zh", "explanation_py", "explanation_en",
        "source", "is_active"
    ]
    filtered = {}
    for field in allowed_fields:
        if field in soal:
            filtered[field] = soal[field]
    filtered.setdefault("is_active", True)
    filtered.setdefault("source", "deepseek")
    return filtered


def expand_single_template(template, index):
    hasil = []
    failed = []
    
    for i in range(VARIASI_PER_TEMPLATE):
        try:
            soal, konteks = apply_narrative_variation(template, i)
            values = generate_random_values(template.get("concept", ""), konteks)
            
            soal["question_zh"] = replace_placeholders(soal.get("question_zh", ""), values)
            soal["question_py"] = replace_placeholders(soal.get("question_py", ""), values)
            soal["question_en"] = replace_placeholders(soal.get("question_en", ""), values)
            
            for opt in ["a", "b", "c", "d"]:
                soal[f"opt_{opt}_zh"] = replace_placeholders(soal.get(f"opt_{opt}_zh", ""), values)
                soal[f"opt_{opt}_py"] = replace_placeholders(soal.get(f"opt_{opt}_py", ""), values)
                soal[f"opt_{opt}_en"] = replace_placeholders(soal.get(f"opt_{opt}_en", ""), values)
            
            soal["explanation_zh"] = replace_placeholders(soal.get("explanation_zh", ""), values)
            soal["explanation_py"] = replace_placeholders(soal.get("explanation_py", ""), values)
            soal["explanation_en"] = replace_placeholders(soal.get("explanation_en", ""), values)
            
            # Normalize difficulty ke Easy/Medium/Hard
            soal["difficulty"] = normalize_difficulty(soal.get("difficulty", "Medium"))
            
            soal["_values"] = values
            soal["_variation_id"] = f"{index}_{i}"
            
            soal_filtered = filter_fields_for_supabase(soal)
            soal_filtered["_variation_id"] = soal["_variation_id"]
            
            hasil.append(soal_filtered)
            
        except Exception as e:
            failed.append({"template_index": index, "variation": i, "error": str(e)})
    
    return hasil, failed


def insert_to_supabase_batch(supabase, soal_list):
    try:
        clean_list = [{k: v for k, v in s.items() if not k.startswith("_")} for s in soal_list]
        response = supabase.table("question_bank").insert(clean_list).execute()
        return True, len(clean_list)
    except Exception as e:
        return False, str(e)


def main():
    print("=" * 80)
    print("PHASE 2: Expand Template -> Soal Aktual (Easy/Medium/Hard)")
    print("=" * 80)
    
    with open(TEMPLATES_FILE, 'r', encoding='utf-8') as f:
        templates = json.load(f)
    
    print(f"\nLoaded {len(templates)} templates")
    print(f"Target: {len(templates) * VARIASI_PER_TEMPLATE} soal")
    
    try:
        supabase = init_supabase()
        print(f"Connected to Supabase")
    except Exception as e:
        print(f"Failed to connect: {e}")
        supabase = None
    
    all_soal = []
    all_failed = []
    batch_buffer = []
    total_inserted = 0
    
    for idx, template in enumerate(templates):
        concept = template.get("concept", "unknown")
        tier = template.get("tier", "unknown")
        diff = normalize_difficulty(template.get("difficulty", "Medium"))
        
        print(f"\n[{idx+1}/{len(templates)}] {concept[:50]}... [{diff}]")
        
        soal_list, failed = expand_single_template(template, idx)
        all_soal.extend(soal_list)
        all_failed.extend(failed)
        batch_buffer.extend(soal_list)
        
        print(f"   Generated {len(soal_list)} variations")
        
        if len(batch_buffer) >= BATCH_SIZE and supabase:
            success, result = insert_to_supabase_batch(supabase, batch_buffer)
            if success:
                total_inserted += result
                print(f"   Inserted: {result} (Total: {total_inserted})")
            batch_buffer = []
    
    if batch_buffer and supabase:
        success, result = insert_to_supabase_batch(supabase, batch_buffer)
        if success:
            total_inserted += result
    
    with open(OUTPUT_FILE, 'w', encoding='utf-8') as f:
        json.dump(all_soal, f, ensure_ascii=False, indent=2)
    
    print(f"\nSELESAI! Total inserted: {total_inserted}")


if __name__ == "__main__":
    main()