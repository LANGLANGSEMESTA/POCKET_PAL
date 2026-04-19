# insert_batch_api.py
import requests
import json

SUPABASE_URL = "https://kmuelfpzgewiljkdjtfe.supabase.co"
SUPABASE_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImttdWVsZnB6Z2V3aWxqa2RqdGZlIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NDQ4NjY2MzAsImV4cCI6MjA2MDQ0MjYzMH0.BOJ-6aihGmiL8hB8A6xTVu9lFzLp2LiOOdO4QvF4nUg"

headers = {
    "apikey": SUPABASE_KEY,
    "Authorization": f"Bearer {SUPABASE_KEY}",
    "Content-Type": "application/json"
}

# Baca semua soal dari JSON
with open("hsk_12k_output/all_questions.json", "r", encoding="utf-8") as f:
    questions = json.load(f)

# Insert batch 500 per request
batch_size = 500
total = len(questions)

for i in range(0, total, batch_size):
    batch = questions[i:i+batch_size]
    
    # Format ulang untuk Supabase insert
    data_to_insert = []
    for q in batch:
        data_to_insert.append({
            "id": q["id"],
            "exam_type": q["exam_type"],
            "level_hsk": q["level_hsk"],
            "level_tocfl": q["level_tocfl"],
            "skill": q["skill"],
            "question_text": q["question_text"],
            "pinyin": q.get("pinyin", ""),
            "audio_url": q.get("audio_url", ""),
            "options": q.get("options", []),
            "correct_answer": q["correct_answer"],
            "explanation": q.get("explanation", ""),
            "explanation_en": "",
            "created_at": "NOW()"
        })
    
    response = requests.post(
        f"{SUPABASE_URL}/rest/v1/question_bank_hsk_tocfl",
        headers=headers,
        json=data_to_insert
    )
    
    if response.status_code == 201:
        print(f"✅ Batch {i//batch_size + 1}: inserted {len(batch)} rows")
    else:
        print(f"❌ Batch {i//batch_size + 1} failed: {response.text}")

print("\n🎉 Done!")