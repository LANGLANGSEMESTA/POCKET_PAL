# update_db_images.py
import json
import random
from pathlib import Path
from supabase import create_client

# ==========================================
# KONFIGURASI SUPABASE
# ==========================================
SUPABASE_URL = "https://kmuelfpzgewiljkdjtfe.supabase.co"
SUPABASE_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImttdWVsZnB6Z2V3aWxqa2RqdGZlIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NDQ4NjY2MzAsImV4cCI6MjA2MDQ0MjYzMH0.BOJ-6aihGmiL8hB8A6xTVu9lFzLp2LiOOdO4QvF4nUg"

supabase = create_client(SUPABASE_URL, SUPABASE_KEY)

# ==========================================
# MAPPING KONSEP KE GAMBAR
# ==========================================
CONCEPT_IMAGES = {
    "eat": {"correct": "eat", "distractors": ["drink", "apple", "rice", "noodles", "water"]},
    "drink": {"correct": "drink", "distractors": ["eat", "water", "tea", "apple", "rice"]},
    "see": {"correct": "see", "distractors": ["book", "tv", "computer", "phone", "pen"]},
    "listen": {"correct": "listen", "distractors": ["phone", "music", "speak", "see", "book"]},
    "speak": {"correct": "speak", "distractors": ["listen", "see", "eat", "drink", "book"]},
    "walk": {"correct": "walk", "distractors": ["stand", "sit", "run", "come", "go"]},
    "go": {"correct": "go", "distractors": ["come", "walk", "run", "stand", "sit"]},
    "buy": {"correct": "buy", "distractors": ["sell", "take", "give", "see", "book"]},
    "sit": {"correct": "sit", "distractors": ["stand", "walk", "run", "eat", "drink"]},
    "stand": {"correct": "stand", "distractors": ["sit", "walk", "run", "eat", "drink"]},
    "open": {"correct": "open", "distractors": ["close", "door", "window", "book", "see"]},
    "close": {"correct": "close", "distractors": ["open", "door", "window", "book", "see"]},
    "school": {"correct": "school", "distractors": ["hospital", "supermarket", "library", "bank", "office"]},
    "hospital": {"correct": "hospital", "distractors": ["school", "supermarket", "library", "bank", "office"]},
    "supermarket": {"correct": "supermarket", "distractors": ["school", "hospital", "library", "bank", "office"]},
    "library": {"correct": "library", "distractors": ["school", "hospital", "supermarket", "bank", "office"]},
    "bank": {"correct": "bank", "distractors": ["school", "hospital", "supermarket", "library", "office"]},
    "home": {"correct": "home", "distractors": ["school", "hospital", "supermarket", "library", "bank"]},
    "book": {"correct": "book", "distractors": ["pen", "computer", "phone", "tv", "table"]},
    "car": {"correct": "car", "distractors": ["bicycle", "motorcycle", "train", "plane", "ship"]},
    "bicycle": {"correct": "bicycle", "distractors": ["car", "motorcycle", "train", "plane", "ship"]},
    "happy": {"correct": "happy", "distractors": ["sad", "angry", "tired", "cry", "smile"]},
    "sad": {"correct": "sad", "distractors": ["happy", "angry", "tired", "cry", "smile"]},
    "angry": {"correct": "angry", "distractors": ["happy", "sad", "tired", "cry", "smile"]},
    "tired": {"correct": "tired", "distractors": ["happy", "sad", "angry", "sleep", "rest"]},
    "hot": {"correct": "hot", "distractors": ["cold", "warm", "cool", "sun", "fire"]},
    "cold": {"correct": "cold", "distractors": ["hot", "warm", "cool", "ice", "snow"]},
    "rain": {"correct": "rain", "distractors": ["sun", "cloud", "snow", "wind", "storm"]},
    "big": {"correct": "big", "distractors": ["small", "tall", "short", "many", "few"]},
    "small": {"correct": "small", "distractors": ["big", "tall", "short", "many", "few"]},
    "many": {"correct": "many", "distractors": ["few", "big", "small", "tall", "short"]},
    "few": {"correct": "few", "distractors": ["many", "big", "small", "tall", "short"]},
    "fast": {"correct": "fast", "distractors": ["slow", "big", "small", "tall", "short"]},
    "slow": {"correct": "slow", "distractors": ["fast", "big", "small", "tall", "short"]},
    "tall": {"correct": "tall", "distractors": ["short", "big", "small", "fast", "slow"]},
    "short": {"correct": "short", "distractors": ["tall", "big", "small", "fast", "slow"]},
    "beautiful": {"correct": "beautiful", "distractors": ["ugly", "smart", "big", "small", "tall"]},
    "smart": {"correct": "smart", "distractors": ["beautiful", "big", "small", "tall", "short"]},
    "mother": {"correct": "mother", "distractors": ["father", "teacher", "student", "me", "you"]},
    "father": {"correct": "father", "distractors": ["mother", "teacher", "student", "me", "you"]},
    "teacher": {"correct": "teacher", "distractors": ["student", "mother", "father", "me", "you"]},
    "student": {"correct": "student", "distractors": ["teacher", "mother", "father", "me", "you"]},
}

def update_questions():
    # Ambil soal HSK1 & HSK2 yang perlu gambar
    response = supabase.table("question_bank_hsk_tocfl")\
        .select("id, question_text, level_hsk")\
        .in_("level_hsk", ["HSK1", "HSK2"])\
        .in_("skill", ["listening", "reading"])\
        .execute()
    
    questions = response.data
    print(f"📝 Menemukan {len(questions)} soal HSK1-2")
    
    updated = 0
    for q in questions:
        text = q["question_text"].lower()
        
        # Cari konsep yang cocok
        concept = None
        for key in CONCEPT_IMAGES.keys():
            if key in text:
                concept = key
                break
        
        if concept and concept in CONCEPT_IMAGES:
            mapping = CONCEPT_IMAGES[concept]
            
            # Buat 6 opsi gambar (1 benar + 5 distractor)
            image_options = [
                {"id": "A", "src": f"/images/clipart/{mapping['correct']}.png", "label": mapping['correct'], "is_correct": True}
            ]
            
            for i, d in enumerate(mapping["distractors"][:5]):
                image_options.append({
                    "id": chr(66 + i),
                    "src": f"/images/clipart/{d}.png",
                    "label": d,
                    "is_correct": False
                })
            
            random.shuffle(image_options)
            
            # Update ke database
            supabase.table("question_bank_hsk_tocfl").update({
                "has_images": True,
                "image_options": json.dumps(image_options)
            }).eq("id", q["id"]).execute()
            
            print(f"✅ {q['level_hsk']} - {q['id'][:8]}... -> {concept}")
            updated += 1
    
    print(f"\n🎉 Selesai! {updated} soal berhasil diupdate dengan gambar.")

if __name__ == "__main__":
    update_questions()