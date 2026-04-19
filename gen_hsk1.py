import json
import random
import uuid
import os

os.makedirs("hsk1_soal", exist_ok=True)

vocab = [
    ["苹果", "píngguǒ", "apple", "🍎"],
    ["水", "shuǐ", "water", "💧"],
    ["手机", "shǒujī", "phone", "📱"],
    ["猫", "māo", "cat", "🐱"],
    ["狗", "gǒu", "dog", "🐶"],
    ["书", "shū", "book", "📖"],
    ["车", "chē", "car", "🚗"],
    ["医院", "yīyuàn", "hospital", "🏥"],
    ["学校", "xuéxiào", "school", "🏫"],
    ["家", "jiā", "home", "🏠"],
    ["吃饭", "chīfàn", "eat", "🍚"],
    ["睡觉", "shuìjiào", "sleep", "😴"],
    ["高兴", "gāoxìng", "happy", "😊"],
    ["生病", "shēngbìng", "sick", "🤒"],
    ["老师", "lǎoshī", "teacher", "👩‍🏫"],
    ["学生", "xuéshēng", "student", "🧑‍🎓"],
    ["飞机", "fēijī", "airplane", "✈️"],
    ["火车", "huǒchē", "train", "🚂"],
    ["牛奶", "niúnǎi", "milk", "🥛"],
    ["茶", "chá", "tea", "🍵"],
    ["爸爸", "bàba", "father", "👨"],
    ["妈妈", "māma", "mother", "👩"],
    ["哥哥", "gēge", "brother", "👦"],
    ["姐姐", "jiějie", "sister", "👧"],
]

all_soal = []

for set_num in range(1, 11):
    used = set()
    for i in range(40):
        available = [v for v in vocab if v[0] not in used]
        if not available:
            used.clear()
            available = vocab
        
        word = random.choice(available)
        used.add(word[0])
        
        others = [v for v in vocab if v[0] != word[0]]
        distractor1 = random.choice(others)
        distractor2 = random.choice([v for v in others if v[0] != distractor1[0]])
        
        options = [
            {"emoji": word[3], "correct": True},
            {"emoji": distractor1[3], "correct": False},
            {"emoji": distractor2[3], "correct": False},
        ]
        random.shuffle(options)
        
        correct_letter = ["A", "B", "C"][[o["correct"] for o in options].index(True)]
        
        soal = {
            "id": str(uuid.uuid4()),
            "set": set_num,
            "no": (set_num-1)*40 + i + 1,
            "type": "L1_P2",
            "audio_script": f"我喜欢{word[0]}",
            "question_text_zh": "听录音，选出对应的图片。",
            "shown_word_zh": word[0],
            "shown_word_pinyin": word[1],
            "shown_word_en": word[2],
            "image_options": options,
            "options": [f"A. {options[0]['emoji']}", f"B. {options[1]['emoji']}", f"C. {options[2]['emoji']}"],
            "correct_answer": correct_letter,
        }
        all_soal.append(soal)

with open("hsk1_soal/hsk1_400_soal.json", "w", encoding="utf-8") as f:
    json.dump(all_soal, f, ensure_ascii=False, indent=2)

with open("hsk1_soal/hsk1_400_soal.csv", "w", encoding="utf-8") as f:
    f.write("set,no,audio,word,answer\n")
    for s in all_soal:
        f.write(f"{s['set']},{s['no']},{s['audio_script']},{s['shown_word_zh']},{s['correct_answer']}\n")

print(f"✅ Selesai! {len(all_soal)} soal")
print(f"📁 Folder: hsk1_soal/")
print(f"📄 File: hsk1_400_soal.json dan hsk1_400_soal.csv")