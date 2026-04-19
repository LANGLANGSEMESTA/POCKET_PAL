# json_to_csv.py
import json
import csv

with open("hsk_12k_output/all_questions.json", "r", encoding="utf-8") as f:
    questions = json.load(f)

with open("hsk_12k_output/questions.csv", "w", newline="", encoding="utf-8") as f:
    writer = csv.writer(f)
    # Header
    writer.writerow(["id", "exam_type", "level_hsk", "level_tocfl", "skill", 
                     "question_text", "pinyin", "audio_url", "options", 
                     "correct_answer", "explanation", "explanation_en"])
    
    for q in questions:
        writer.writerow([
            q["id"], q["exam_type"], q["level_hsk"], q["level_tocfl"], q["skill"],
            q["question_text"], q.get("pinyin", ""), q.get("audio_url", ""),
            json.dumps(q.get("options", [])), q["correct_answer"],
            q.get("explanation", ""), ""
        ])

print("✅ CSV created: hsk_12k_output/questions.csv")