# fix_sql.py
import json

# Baca file JSON hasil generate
with open("./hsk_12k_output/all_questions.json", "r", encoding="utf-8") as f:
    questions = json.load(f)

# Buat file SQL baru
sql_file = open("./hsk_12k_output/insert_questions_fixed.sql", "w", encoding="utf-8")

for q in questions:
    # Escape single quotes
    question_text = q.get("question_text", "").replace("'", "''")
    options_json = json.dumps(q.get("options", []))
    correct_answer = q.get("correct_answer", "").replace("'", "''")
    explanation = q.get("explanation", "").replace("'", "''")
    explanation_en = q.get("explanation_en", "").replace("'", "''") if q.get("explanation_en") else ""
    pinyin = q.get("pinyin", "").replace("'", "''") if q.get("pinyin") else ""
    audio_url = q.get("audio_url", "") if q.get("audio_url") else ""
    term_traditional = ""  # Kosong dulu, nanti bisa diisi
    
    # Handle audio_url
    if audio_url:
        audio_url_sql = f"'{audio_url}'"
    else:
        audio_url_sql = "NULL"
    
    # Handle term_traditional (NULL untuk sekarang)
    term_traditional_sql = "NULL"
    
    # Handle pinyin
    if pinyin:
        pinyin_sql = f"'{pinyin}'"
    else:
        pinyin_sql = "NULL"
    
    # Handle explanation_en
    if explanation_en:
        explanation_en_sql = f"'{explanation_en}'"
    else:
        explanation_en_sql = "NULL"
    
    sql = f"""INSERT INTO question_bank_hsk_tocfl (id, exam_type, level_hsk, level_tocfl, skill, question_text, term_traditional, pinyin, audio_url, options, correct_answer, explanation, explanation_en, created_at) VALUES ('{q['id']}', '{q['exam_type']}', '{q['level_hsk']}', '{q['level_tocfl']}', '{q['skill']}', '{question_text}', {term_traditional_sql}, {pinyin_sql}, {audio_url_sql}, '{options_json}', '{correct_answer}', '{explanation}', {explanation_en_sql}, NOW());\n"""
    
    sql_file.write(sql)

sql_file.close()
print(f"✅ SQL file created: hsk_12k_output/insert_questions_fixed.sql")
print(f"Total {len(questions)} INSERT statements")