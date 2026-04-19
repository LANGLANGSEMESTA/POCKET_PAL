import json
import random
import uuid
import os
from hsk_l1_picturable_my import VOCAB_PICTURABLE_L1, VOCAB_P4_LOCATIONS

OUTPUT_DIR = "hsk_questions/outputs"
os.makedirs(OUTPUT_DIR, exist_ok=True)

QTYPES = [
    {"qt":"L1_P1","part":1,"skill":"listening","count":5},
    {"qt":"L1_P2","part":2,"skill":"listening","count":5},
    {"qt":"L1_P3","part":3,"skill":"listening","count":5},
    {"qt":"L1_P4","part":4,"skill":"listening","count":5},
    {"qt":"L1_R1","part":1,"skill":"reading","count":5},
    {"qt":"L1_R2","part":2,"skill":"reading","count":5},
    {"qt":"L1_R3","part":3,"skill":"reading","count":5},
    {"qt":"L1_R4","part":4,"skill":"reading","count":5},
]

SENTENCE_PATTERNS = {
    "eat": ["我吃{word}", "爸爸吃{word}", "妈妈吃{word}"],
    "drink": ["我喝{word}", "他喝{word}", "她喝{word}"],
    "go": ["我去{word}", "爸爸去{word}", "妈妈去{word}"],
    "like": ["我喜欢{word}", "他喜欢{word}", "她喜欢{word}"],
    "see": ["我看{word}", "爸爸看{word}"],
    "have": ["我有{word}", "妈妈有{word}"],
    "default": ["这是{word}", "{word}很好", "我爱{word}"],
}

VERBS = ["吃","喝","去","看","买","爱","喜欢","有"]

def get_sentence(word_zh):
    if word_zh in ["水","茶","牛奶"]:
        pattern = random.choice(SENTENCE_PATTERNS["drink"])
    elif word_zh in ["米饭","面包","苹果","鸡蛋","包子","饺子"]:
        pattern = random.choice(SENTENCE_PATTERNS["eat"])
    elif word_zh in ["学校","医院","超市","商店","饭店","家","大学"]:
        pattern = random.choice(SENTENCE_PATTERNS["go"])
    elif word_zh in VERBS:
        return f"我{word_zh}"
    else:
        pattern = random.choice(SENTENCE_PATTERNS["default"])
    return pattern.format(word=word_zh)

def get_distractors(correct_word, count=2):
    others = [w for w in VOCAB_PICTURABLE_L1 if w[0] != correct_word]
    return random.sample(others, count)

def generate_l1_p1(vocab, set_num, q_num):
    zh, trad, py, en, em = vocab
    is_match = random.choice([True, False])
    if is_match:
        return {
            "id": str(uuid.uuid4()), "set": set_num, "no": q_num, "type": "L1_P1",
            "skill": "listening", "audio_script": get_sentence(zh),
            "question_text_zh": "听录音，判断图片是否正确。",
            "shown_word_zh": zh, "shown_word_traditional": trad, "pinyin": py,
            "shown_word_en": en, "shown_word_emoji": em,
            "image_options": [{"emoji": em, "is_correct": True}],
            "options": ["A. 对 ✓", "B. 错 ✗"],
            "correct_answer": "A. 对 ✓",
            "explanation_en": f"The audio matches the image ({zh})."
        }
    else:
        wrong = random.choice([w for w in VOCAB_PICTURABLE_L1 if w[0] != zh])
        return {
            "id": str(uuid.uuid4()), "set": set_num, "no": q_num, "type": "L1_P1",
            "skill": "listening", "audio_script": get_sentence(zh),
            "question_text_zh": "听录音，判断图片是否正确。",
            "shown_word_zh": wrong[0], "shown_word_traditional": wrong[1], "pinyin": wrong[2],
            "shown_word_en": wrong[3], "shown_word_emoji": wrong[4],
            "image_options": [{"emoji": wrong[4], "is_correct": False}],
            "options": ["A. 对 ✓", "B. 错 ✗"],
            "correct_answer": "B. 错 ✗",
            "explanation_en": f"The audio says {zh}, but the image shows {wrong[0]}."
        }

def generate_l1_p2(vocab, set_num, q_num):
    zh, trad, py, en, em = vocab
    d1, d2 = get_distractors(zh)
    opts = [
        {"emoji": em, "word_zh": zh, "pinyin": py, "en": en, "is_correct": True},
        {"emoji": d1[4], "word_zh": d1[0], "pinyin": d1[2], "en": d1[3], "is_correct": False},
        {"emoji": d2[4], "word_zh": d2[0], "pinyin": d2[2], "en": d2[3], "is_correct": False},
    ]
    random.shuffle(opts)
    letters = ["A", "B", "C"]
    correct_letter = letters[[o["is_correct"] for o in opts].index(True)]
    
    return {
        "id": str(uuid.uuid4()), "set": set_num, "no": q_num, "type": "L1_P2",
        "skill": "listening", "audio_script": get_sentence(zh),
        "question_text_zh": "听录音，选出对应的图片。",
        "shown_word_zh": zh, "shown_word_traditional": trad, "pinyin": py,
        "shown_word_en": en, "shown_word_emoji": em,
        "image_options": opts,
        "options": [f"{letters[i]}. {opts[i]['emoji']}" for i in range(3)],
        "correct_answer": correct_letter,
        "explanation_en": f"The audio says '{get_sentence(zh)}', so the correct image is {zh} ({em})."
    }

def generate_l1_p3(vocab, set_num, q_num):
    zh, trad, py, en, em = vocab
    d1, d2 = get_distractors(zh)
    dialog = f"男：你有{zh}吗？ 女：有，我有{zh}。" if random.random() > 0.5 else f"男：这是{zh}吗？ 女：是，这是{zh}。"
    opts = [
        {"emoji": em, "word_zh": zh, "is_correct": True},
        {"emoji": d1[4], "word_zh": d1[0], "is_correct": False},
        {"emoji": d2[4], "word_zh": d2[0], "is_correct": False},
    ]
    random.shuffle(opts)
    letters = ["A", "B", "C"]
    correct_letter = letters[[o["is_correct"] for o in opts].index(True)]
    
    return {
        "id": str(uuid.uuid4()), "set": set_num, "no": q_num, "type": "L1_P3",
        "skill": "listening", "audio_script": dialog,
        "question_text_zh": "听对话，选出对应的图片。",
        "shown_word_zh": zh, "shown_word_traditional": trad, "pinyin": py,
        "shown_word_en": en, "shown_word_emoji": em,
        "image_options": opts,
        "options": [f"{letters[i]}. {opts[i]['emoji']}" for i in range(3)],
        "correct_answer": correct_letter,
        "explanation_en": f"The dialog is about {zh}."
    }

def generate_l1_p4(vocab, set_num, q_num):
    zh, trad, py, en, em = vocab
    locations = [w for w in VOCAB_P4_LOCATIONS if w[0] != zh]
    wrongs = random.sample(locations, 2)
    opts_list = [[zh, trad, py, en, em]] + wrongs
    random.shuffle(opts_list)
    letters = ["A", "B", "C"]
    correct_idx = next(i for i, o in enumerate(opts_list) if o[0] == zh)
    
    return {
        "id": str(uuid.uuid4()), "set": set_num, "no": q_num, "type": "L1_P4",
        "skill": "listening", "audio_script": f"爸爸在{zh}工作。他在哪儿工作？",
        "question_text_zh": "听录音，回答问题。",
        "shown_word_zh": zh, "shown_word_traditional": trad, "pinyin": py,
        "shown_word_en": en, "shown_word_emoji": em,
        "options": [f"{letters[i]}. {opts_list[i][0]}" for i in range(3)],
        "correct_answer": f"{letters[correct_idx]}. {zh}",
        "explanation_en": f"The audio says father works at {zh}."
    }

def generate_l1_r1(vocab, set_num, q_num):
    zh, trad, py, en, em = vocab
    is_match = random.choice([True, False])
    if is_match:
        return {
            "id": str(uuid.uuid4()), "set": set_num, "no": q_num, "type": "L1_R1",
            "skill": "reading", "audio_script": None,
            "question_text_zh": f"图片和词语是否匹配？",
            "shown_word_zh": zh, "shown_word_traditional": trad, "pinyin": py,
            "shown_word_en": en, "shown_word_emoji": em,
            "image_options": [{"emoji": em, "is_correct": True}],
            "options": ["A. 对 ✓", "B. 错 ✗"],
            "correct_answer": "A. 对 ✓",
            "explanation_en": f"The image matches the word {zh}."
        }
    else:
        wrong = random.choice([w for w in VOCAB_PICTURABLE_L1 if w[0] != zh])
        return {
            "id": str(uuid.uuid4()), "set": set_num, "no": q_num, "type": "L1_R1",
            "skill": "reading", "audio_script": None,
            "question_text_zh": f"图片和词语是否匹配？",
            "shown_word_zh": wrong[0], "shown_word_traditional": wrong[1], "pinyin": wrong[2],
            "shown_word_en": wrong[3], "shown_word_emoji": wrong[4],
            "image_options": [{"emoji": wrong[4], "is_correct": False}],
            "options": ["A. 对 ✓", "B. 错 ✗"],
            "correct_answer": "B. 错 ✗",
            "explanation_en": f"The image shows {wrong[0]}, but the word is {zh}."
        }

def generate_l1_r2(vocab, set_num, q_num):
    zh, trad, py, en, em = vocab
    d1, d2 = get_distractors(zh)
    sentence = f"这是{zh}。" if random.random() > 0.5 else f"我喜欢{zh}。"
    opts = [
        {"emoji": em, "is_correct": True},
        {"emoji": d1[4], "is_correct": False},
        {"emoji": d2[4], "is_correct": False},
    ]
    random.shuffle(opts)
    letters = ["A", "B", "C"]
    correct_letter = letters[[o["is_correct"] for o in opts].index(True)]
    
    return {
        "id": str(uuid.uuid4()), "set": set_num, "no": q_num, "type": "L1_R2",
        "skill": "reading", "audio_script": None,
        "question_text_zh": sentence,
        "shown_word_zh": zh, "shown_word_traditional": trad, "pinyin": py,
        "shown_word_en": en, "shown_word_emoji": em,
        "image_options": opts,
        "options": [f"{letters[i]}. {opts[i]['emoji']}" for i in range(3)],
        "correct_answer": correct_letter,
        "explanation_en": f"The sentence says '{sentence}', so the correct image is {zh}."
    }

def generate_l1_r3(vocab, set_num, q_num):
    zh, trad, py, en, em = vocab
    others = random.sample([w for w in VOCAB_PICTURABLE_L1 if w[0] != zh], 5)
    all_words = [[zh, trad, py, en, em]] + others
    random.shuffle(all_words)
    letters = ["A", "B", "C", "D", "E", "F"]
    sentence = f"我喜欢吃{zh}。" if random.random() > 0.5 else f"这是{zh}。"
    blank_sentence = sentence.replace(zh, "______")
    
    return {
        "id": str(uuid.uuid4()), "set": set_num, "no": q_num, "type": "L1_R3",
        "skill": "reading", "audio_script": None,
        "question_text_zh": blank_sentence,
        "shown_word_zh": zh, "shown_word_traditional": trad, "pinyin": py,
        "shown_word_en": en, "shown_word_emoji": em,
        "options": [f"{letters[i]}. {all_words[i][0]} ({all_words[i][2]})" for i in range(6)],
        "correct_answer": f"{letters[all_words.index([zh, trad, py, en, em])]}. {zh} ({py})",
        "explanation_en": f"The sentence needs the word {zh}."
    }

def generate_l1_r4(vocab, set_num, q_num):
    zh, trad, py, en, em = vocab
    others = random.sample([w for w in VOCAB_PICTURABLE_L1 if w[0] != zh], 2)
    opts_list = [[zh, trad, py, en, em]] + others
    random.shuffle(opts_list)
    letters = ["A", "B", "C"]
    dialog = f"A: 这是什么？ B: 这是{zh}。" if random.random() > 0.5 else f"A: 你喜欢{zh}吗？ B: 喜欢。"
    blank_dialog = dialog.replace(zh, "______")
    
    return {
        "id": str(uuid.uuid4()), "set": set_num, "no": q_num, "type": "L1_R4",
        "skill": "reading", "audio_script": None,
        "question_text_zh": blank_dialog,
        "shown_word_zh": zh, "shown_word_traditional": trad, "pinyin": py,
        "shown_word_en": en, "shown_word_emoji": em,
        "options": [f"{letters[i]}. {opts_list[i][0]}" for i in range(3)],
        "correct_answer": f"{letters[[o[0] for o in opts_list].index(zh)]}. {zh}",
        "explanation_en": f"The dialog needs the word {zh}."
    }

# ============================================================
# MAIN GENERATION
# ============================================================
SETS = 10
TOTAL_QUESTIONS = SETS * 40

print("=" * 60)
print("HSK 3.0 Level 1 Question Generator (LENGKAP)")
print(f"Target: {SETS} sets × 40 soal = {TOTAL_QUESTIONS} soal")
print(f"Output folder: {OUTPUT_DIR}")
print("=" * 60)

all_questions = []
question_num = 0

for set_num in range(1, SETS + 1):
    print(f"\n── Generating SET {set_num}/{SETS} ──")
    used_vocab = set()
    
    for qtype in QTYPES:
        for _ in range(qtype["count"]):
            available = [v for v in VOCAB_PICTURABLE_L1 if v[0] not in used_vocab]
            if not available:
                used_vocab.clear()
                available = VOCAB_PICTURABLE_L1.copy()
            
            vocab = random.choice(available)
            used_vocab.add(vocab[0])
            question_num += 1
            
            if qtype["qt"] == "L1_P1":
                q = generate_l1_p1(vocab, set_num, question_num)
            elif qtype["qt"] == "L1_P2":
                q = generate_l1_p2(vocab, set_num, question_num)
            elif qtype["qt"] == "L1_P3":
                q = generate_l1_p3(vocab, set_num, question_num)
            elif qtype["qt"] == "L1_P4":
                q = generate_l1_p4(vocab, set_num, question_num)
            elif qtype["qt"] == "L1_R1":
                q = generate_l1_r1(vocab, set_num, question_num)
            elif qtype["qt"] == "L1_R2":
                q = generate_l1_r2(vocab, set_num, question_num)
            elif qtype["qt"] == "L1_R3":
                q = generate_l1_r3(vocab, set_num, question_num)
            elif qtype["qt"] == "L1_R4":
                q = generate_l1_r4(vocab, set_num, question_num)
            else:
                continue
            
            all_questions.append(q)
            
            if question_num % 50 == 0:
                print(f"  ✅ {question_num}/{TOTAL_QUESTIONS}")

# ============================================================
# SAVE RESULTS
# ============================================================
print("\n" + "=" * 60)
print("Saving results...")

# Save as JSON
json_path = os.path.join(OUTPUT_DIR, "hsk1_l1_all_questions.json")
with open(json_path, "w", encoding="utf-8") as f:
    json.dump(all_questions, f, ensure_ascii=False, indent=2)
print(f"✅ JSON saved: {json_path}")

# Save as CSV
csv_path = os.path.join(OUTPUT_DIR, "hsk1_l1_all_questions.csv")
import csv
with open(csv_path, "w", encoding="utf-8", newline="") as f:
    if all_questions:
        fieldnames = ["id", "set", "no", "type", "skill", "audio_script", "question_text_zh", 
                      "shown_word_zh", "pinyin", "shown_word_en", "shown_word_emoji", 
                      "options", "correct_answer", "explanation_en"]
        writer = csv.DictWriter(f, fieldnames=fieldnames)
        writer.writeheader()
        for q in all_questions:
            row = {k: q.get(k, "") for k in fieldnames}
            row["options"] = json.dumps(q.get("options", []), ensure_ascii=False)
            writer.writerow(row)
print(f"✅ CSV saved: {csv_path}")

# Summary
print("\n" + "=" * 60)
print("✅ GENERATION COMPLETE!")
print(f"📊 Total questions: {len(all_questions)}/{TOTAL_QUESTIONS}")
print(f"📁 Output folder: {os.path.abspath(OUTPUT_DIR)}")
print("\nSample questions:")
for q in all_questions[:3]:
    print(f"  {q['type']} Q{q['no']}: {q.get('audio_script', q.get('question_text_zh', ''))[:30]}...")
print("=" * 60)