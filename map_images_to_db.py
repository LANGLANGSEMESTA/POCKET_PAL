import json
import random
from supabase import create_client
from pathlib import Path

# ==========================================
# KONFIGURASI SUPABASE
# ==========================================
SUPABASE_URL = "https://kmuelfpzgewiljkdjtfe.supabase.co"  # Ganti dengan URL project-mu
SUPABASE_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."       # Ganti dengan anon key

supabase = create_client(SUPABASE_URL, SUPABASE_KEY)

# ==========================================
# Daftar Gambar yang Tersedia
# ==========================================
image_folder = Path("public/images/clipart")
available_images = [f.stem for f in image_folder.glob("*.png")]  # ['eat', 'drink', ...]

print(f"📸 Gambar tersedia: {available_images}")

# ==========================================
# Mapping: Konsep -> Gambar yang Cocok
# ==========================================
# Setiap konsep (misal: makan) punya 1 gambar utama + beberapa gambar salah (distractor)
CONCEPT_IMAGES = {
    "eat": {"correct": "eat", "distractors": ["drink", "book", "phone"]},
    "drink": {"correct": "drink", "distractors": ["eat", "car", "computer"]},
    "go_to_school": {"correct": "school", "distractors": ["hospital", "supermarket", "bicycle"]},
    # 🚀 Tambahkan mapping untuk semua konsep yang muncul di soal HSK 1-2
}

def update_questions_with_images():
    """Update soal listening/reading HSK 1-2 yang membutuhkan gambar"""
    
    # Ambil soal HSK1 & HSK2 yang butuh gambar
    # Contoh: skill listening, question_type mengandung 'image'
    response = supabase.table("question_bank_hsk_tocfl")\
        .select("id, question_text")\
        .in_("level_hsk", ["HSK1", "HSK2"])\
        .eq("has_images", False)\
        .limit(100)\
        .execute()
    
    questions = response.data
    print(f"📝 Menemukan {len(questions)} soal yang perlu gambar")
    
    for q in questions:
        # Tentukan konsep dari question_text (contoh sederhana)
        text = q["question_text"].lower()
        concept = None
        
        if "吃" in text or "eat" in text:
            concept = "eat"
        elif "喝" in text or "drink" in text:
            concept = "drink"
        elif "学校" in text or "school" in text:
            concept = "go_to_school"
        # 🚀 Tambahkan kondisi untuk konsep lain
        
        if concept and concept in CONCEPT_IMAGES:
            mapping = CONCEPT_IMAGES[concept]
            
            # Bangun 6 opsi gambar (1 benar + 5 distractor)
            correct_img = mapping["correct"]
            distractors = mapping["distractors"]
            
            # Pastikan total opsi = 6
            while len(distractors) < 5:
                distractors.append(random.choice(available_images))
            
            image_options = [
                {"id": "A", "src": f"/images/clipart/{correct_img}.png", "label": correct_img, "is_correct": True}
            ]
            for i, d in enumerate(distractors[:5]):
                image_options.append({
                    "id": chr(66 + i),  # B, C, D, E, F
                    "src": f"/images/clipart/{d}.png",
                    "label": d,
                    "is_correct": False
                })
            
            # Acak urutan gambar
            random.shuffle(image_options)
            
            # Update ke database
            supabase.table("question_bank_hsk_tocfl").update({
                "has_images": True,
                "image_options": json.dumps(image_options),
                "question_type": "image_match"
            }).eq("id", q["id"]).execute()
            
            print(f"✅ Updated: {q['id']} -> {concept}")
        else:
            print(f"⚠️ Skip: {q['id']} (concept not found)")

if __name__ == "__main__":
    update_questions_with_images()