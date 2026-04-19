#!/usr/bin/env python3
"""
HSK 3.0 & TOCFL Question Generator with Audio
CSCAGateway - Generate thousands of questions automatically
"""

import json
import uuid
import random
import asyncio
import os
from pathlib import Path
from datetime import datetime
from typing import List, Dict, Optional
import edge_tts

# ============================================
# KONFIGURASI
# ============================================
OUTPUT_DIR = Path("./hsk_questions_output")
AUDIO_DIR = OUTPUT_DIR / "audio"
OUTPUT_DIR.mkdir(exist_ok=True)
AUDIO_DIR.mkdir(exist_ok=True)

# Voice untuk TTS (Mandarin natural)
VOICE_MANDARIN = "zh-CN-XiaoxiaoNeural"  # Perempuan, natural
VOICE_MANDARIN_MALE = "zh-CN-YunxiNeural"  # Laki-laki

# ============================================
# KOSAKATA HSK 3.0 LEVEL 1-2 (Standar Resmi)
# ============================================
HSK1_VOCAB = {
    "greetings": ["你好", "再见", "谢谢", "对不起", "没关系"],
    "people": ["我", "你", "他", "她", "我们", "你们", "他们", "人", "名字"],
    "family": ["爸爸", "妈妈", "哥哥", "姐姐", "弟弟", "妹妹", "家"],
    "actions": ["吃", "喝", "看", "听", "说", "走", "来", "去", "买", "卖", "坐", "站"],
    "food": ["米饭", "面条", "苹果", "水", "茶", "咖啡", "牛奶", "鸡蛋"],
    "objects": ["书", "笔", "桌子", "椅子", "手机", "电脑", "电视", "车"],
    "places": ["学校", "医院", "超市", "家", "公司", "饭店", "图书馆", "银行"],
    "time": ["今天", "明天", "昨天", "现在", "早上", "中午", "晚上", "点", "分"],
    "numbers": ["一", "二", "三", "四", "五", "六", "七", "八", "九", "十", "百", "千"],
    "adjectives": ["好", "坏", "大", "小", "多", "少", "快", "慢", "高", "矮", "漂亮", "聪明"],
    "question": ["什么", "谁", "哪里", "为什么", "怎么", "多少", "几"],
    "particles": ["了", "吗", "呢", "的", "得"],
}

HSK2_VOCAB = {
    # Tambahan 300 kata untuk level 2
    "extended_actions": ["帮助", "告诉", "回答", "提问", "学习", "工作", "休息", "运动", "唱歌", "跳舞"],
    "extended_places": ["机场", "火车站", "地铁站", "公园", "商场", "电影院", "医院", "邮局"],
    "extended_time": ["年", "月", "日", "星期", "周末", "时候", "时间", "一会儿"],
    "weather": ["天气", "下雨", "下雪", "热", "冷", "暖和", "凉快", "晴天", "阴天"],
    "feelings": ["高兴", "难过", "生气", "担心", "着急", "紧张", "轻松", "累"],
    "transport": ["公共汽车", "出租车", "地铁", "火车", "飞机", "船", "自行车"],
    "more_adjectives": ["容易", "困难", "便宜", "贵", "新", "旧", "干净", "脏", "饱", "饿"],
}

# ============================================
# TEMPLATE SOAL
# ============================================
TEMPLATES = {
    "HSK1_listening": [
        {"pattern": "{greeting}", "question": "Apa yang diucapkan?", "options": ["Salam pembuka", "Ucapan terima kasih", "Permintaan maaf", "Ucapan selamat tinggal"]},
        {"pattern": "这是{object}", "question": "Ini apa?", "options": ["{object}", "Buku", "Meja", "Kursi"]},
        {"pattern": "{person}在{place}", "question": "{person} sedang di mana?", "options": ["{place}", "Sekolah", "Rumah", "Kantor"]},
        {"pattern": "{person}吃{food}", "question": "{person} makan apa?", "options": ["{food}", "Nasi", "Mie", "Apel"]},
        {"pattern": "今天是{day}", "question": "Hari ini hari apa?", "options": ["{day}", "Senin", "Selasa", "Rabu"]},
    ],
    "HSK1_reading": [
        {"pattern": "{person}{action}{object}", "options": ["{person} melakukan sesuatu", "{person} diam", "{person} pergi", "{person} datang"]},
        {"pattern": "{number}{measure}{object}", "question": "Berapa jumlahnya?", "options": ["{number}", "Satu", "Dua", "Tiga"]},
    ],
    "TOCFL_A1_listening": [
        {"pattern": "{greeting}", "question": "這是什麼意思？", "options": ["打招呼", "謝謝", "對不起", "再見"]},
        {"pattern": "這是{object}", "question": "這是什麼？", "options": ["{object}", "書", "桌子", "椅子"]},
    ],
}

# ============================================
# KELAS UTAMA
# ============================================

class HSKQuestionGenerator:
    def __init__(self):
        self.questions = []
        self.stats = {"generated": 0, "passed_curation": 0, "failed_curation": 0, "fixed": 0}
        
    def generate_pinyin(self, text: str) -> str:
        """Generate pinyin untuk teks Mandarin"""
        # Mapping sederhana (untuk production, pakai library pypinyin)
        pinyin_map = {
            "你好": "nǐ hǎo", "再见": "zài jiàn", "谢谢": "xiè xiè", "对不起": "duì bu qǐ",
            "我": "wǒ", "你": "nǐ", "他": "tā", "她": "tā", "我们": "wǒ men",
            "吃": "chī", "喝": "hē", "看": "kàn", "听": "tīng", "说": "shuō",
            "苹果": "píng guǒ", "水": "shuǐ", "书": "shū", "电脑": "diàn nǎo",
            "学校": "xué xiào", "医院": "yī yuàn", "家": "jiā", "今天": "jīn tiān",
        }
        return pinyin_map.get(text, text)
    
    def generate_options(self, correct: str, category: str, num_options: int = 4) -> List[str]:
        """Generate opsi jawaban dengan distractor yang logis"""
        options = [correct]
        
        # Distractor berdasarkan kategori
        distractors_by_category = {
            "greeting": ["再见", "谢谢", "对不起"],
            "action": ["吃", "喝", "看", "听"],
            "object": ["书", "笔", "桌子", "椅子"],
            "place": ["学校", "医院", "超市", "家"],
            "person": ["我", "你", "他", "她"],
            "food": ["米饭", "面条", "苹果", "水"],
            "number": ["一", "二", "三", "四"],
        }
        
        category_distractors = distractors_by_category.get(category, ["好", "大", "小", "多"])
        
        for d in category_distractors:
            if d != correct and len(options) < num_options:
                options.append(d)
        
        # Randomize opsi
        random.shuffle(options)
        return options
    
    def auto_curate(self, question: Dict) -> Dict:
        """Auto-curation: filter dan perbaiki soal yang jelek"""
        issues = []
        
        # Cek 1: Panjang kalimat
        text = question.get("question_text", "")
        if len(text) < 2 or len(text) > 50:
            issues.append("length_issue")
        
        # Cek 2: Opsi duplikat
        options = question.get("options", [])
        if len(set(options)) < len(options):
            issues.append("duplicate_options")
            # Perbaiki: hapus duplikat
            question["options"] = list(set(options))
        
        # Cek 3: Jawaban benar harus ada di opsi
        if question.get("correct_answer") not in question.get("options", []):
            issues.append("correct_not_in_options")
            # Perbaiki: tambahkan jawaban benar ke opsi
            if question["options"]:
                question["options"][0] = question["correct_answer"]
        
        # Cek 4: Pinyin harus ada untuk HSK
        if question.get("exam_type") == "HSK" and question.get("level_hsk") in ["HSK1", "HSK2"]:
            if not question.get("pinyin"):
                issues.append("missing_pinyin")
                question["pinyin"] = self.generate_pinyin(text)
        
        question["curation_issues"] = issues
        question["curation_score"] = max(0, 100 - len(issues) * 20)
        
        return question
    
    def generate_hsk1_questions(self, target_count: int = 500) -> List[Dict]:
        """Generate soal HSK Level 1"""
        questions = []
        
        for i in range(target_count):
            # Pilih template random
            template = random.choice(TEMPLATES["HSK1_listening"])
            
            # Pilih vocab random
            person = random.choice(HSK1_VOCAB["people"])
            action = random.choice(HSK1_VOCAB["actions"])
            obj = random.choice(HSK1_VOCAB["objects"])
            place = random.choice(HSK1_VOCAB["places"])
            food = random.choice(HSK1_VOCAB["food"])
            greeting = random.choice(HSK1_VOCAB["greetings"])
            
            # Generate teks soal
            text = template["pattern"].format(
                person=person, action=action, object=obj, 
                place=place, food=food, greeting=greeting,
                day=random.choice(["星期一", "星期二", "星期三"])
            )
            
            # Generate opsi
            correct = text
            category = random.choice(["greeting", "action", "object", "place", "person", "food"])
            options = self.generate_options(correct, category)
            
            question = {
                "id": str(uuid.uuid4()),
                "exam_type": "HSK",
                "level_hsk": "HSK1",
                "level_tocfl": None,
                "skill": random.choice(["listening", "reading"]),
                "question_text": text,
                "term_traditional": text,  # Simplified = Traditional untuk HSK L1
                "pinyin": self.generate_pinyin(text),
                "options": options,
                "correct_answer": correct,
                "explanation": f"Kalimat '{text}' berarti dalam konteks ini adalah jawaban yang benar.",
                "explanation_en": f"The sentence '{text}' is the correct answer in this context.",
                "difficulty": 1,
                "is_free": True,
                "created_at": datetime.now().isoformat()
            }
            
            # Auto-curate
            question = self.auto_curate(question)
            questions.append(question)
            self.stats["generated"] += 1
            
            if question["curation_score"] >= 60:
                self.stats["passed_curation"] += 1
            else:
                self.stats["failed_curation"] += 1
                if len(question.get("curation_issues", [])) <= 2:
                    self.stats["fixed"] += 1
        
        return questions
    
    def generate_hsk2_questions(self, target_count: int = 500) -> List[Dict]:
        """Generate soal HSK Level 2"""
        questions = []
        
        all_vocab = {**HSK1_VOCAB, **HSK2_VOCAB}
        
        for i in range(target_count):
            # Kalimat lebih kompleks untuk level 2
            templates_l2 = [
                f"{random.choice(all_vocab['people'])}每天{random.choice(all_vocab['actions'])}{random.choice(all_vocab['food'])}",
                f"今天{random.choice(all_vocab['weather'])}，{random.choice(all_vocab['people'])}很{random.choice(all_vocab['feelings'])}",
                f"{random.choice(all_vocab['people'])}坐{random.choice(all_vocab['transport'])}去{random.choice(all_vocab['places'])}",
            ]
            
            text = random.choice(templates_l2)
            
            question = {
                "id": str(uuid.uuid4()),
                "exam_type": "HSK",
                "level_hsk": "HSK2",
                "level_tocfl": None,
                "skill": random.choice(["listening", "reading"]),
                "question_text": text,
                "term_traditional": text,
                "pinyin": self.generate_pinyin(text),
                "options": self.generate_options(text, "action", 4),
                "correct_answer": text,
                "explanation": f"Kalimat '{text}' adalah jawaban yang benar.",
                "explanation_en": f"The sentence '{text}' is the correct answer.",
                "difficulty": 2,
                "is_free": True,
                "created_at": datetime.now().isoformat()
            }
            
            question = self.auto_curate(question)
            questions.append(question)
            self.stats["generated"] += 1
            
        return questions
    
    def generate_tocfl_a1_questions(self, target_count: int = 300) -> List[Dict]:
        """Generate soal TOCFL Level A1 (Traditional Chinese, tanpa pinyin)"""
        questions = []
        
        # Konversi simplified ke traditional (mapping sederhana)
        simp_to_trad = {
            "你": "你", "好": "好", "我": "我", "他": "他", "她": "她",
            "们": "們", "吃": "吃", "喝": "喝", "看": "看", "听": "聽",
            "说": "說", "书": "書", "电": "電", "脑": "腦", "医": "醫",
            "院": "院", "学": "學", "校": "校", "饭": "飯", "馆": "館",
        }
        
        def to_traditional(text: str) -> str:
            for simp, trad in simp_to_trad.items():
                text = text.replace(simp, trad)
            return text
        
        for i in range(target_count):
            # Ambil dari HSK1 questions, konversi ke traditional
            hsk_question = self.generate_hsk1_questions(1)[0]
            
            question = {
                "id": str(uuid.uuid4()),
                "exam_type": "TOCFL",
                "level_hsk": None,
                "level_tocfl": "A1",
                "skill": hsk_question["skill"],
                "question_text": to_traditional(hsk_question["question_text"]),
                "term_traditional": to_traditional(hsk_question["question_text"]),
                "pinyin": None,  # TOCFL tidak pakai pinyin
                "options": [to_traditional(opt) for opt in hsk_question["options"]],
                "correct_answer": to_traditional(hsk_question["correct_answer"]),
                "explanation": f"TOCFL A1: {hsk_question['explanation']}",
                "explanation_en": hsk_question["explanation_en"],
                "difficulty": 1,
                "is_free": True,
                "created_at": datetime.now().isoformat()
            }
            
            questions.append(question)
            self.stats["generated"] += 1
        
        return questions
    
    async def generate_audio_batch(self, questions: List[Dict], batch_size: int = 50) -> List[Dict]:
        """Generate audio untuk semua soal listening"""
        print(f"🎤 Generating audio for {len(questions)} questions...")
        
        # Filter hanya soal listening
        listening_questions = [q for q in questions if q["skill"] == "listening"]
        
        for i, q in enumerate(listening_questions):
            audio_filename = f"{q['id']}.mp3"
            audio_path = AUDIO_DIR / audio_filename
            
            # Cek jika audio sudah ada
            if audio_path.exists():
                q["audio_url"] = f"/audio/{audio_filename}"
                continue
            
            # Generate audio
            try:
                communicate = edge_tts.Communicate(q["question_text"], VOICE_MANDARIN)
                await communicate.save(str(audio_path))
                q["audio_url"] = f"/audio/{audio_filename}"
                print(f"  ✅ {i+1}/{len(listening_questions)}: {audio_filename}")
            except Exception as e:
                print(f"  ❌ Failed: {q['id']} - {e}")
                q["audio_url"] = None
        
        return questions
    
    def save_to_json(self, questions: List[Dict], filename: str):
        """Simpan soal ke file JSON"""
        output_path = OUTPUT_DIR / filename
        with open(output_path, "w", encoding="utf-8") as f:
            json.dump(questions, f, ensure_ascii=False, indent=2)
        print(f"💾 Saved: {output_path}")
        return output_path
    
    def generate_sql_inserts(self, questions: List[Dict], filename: str = "insert_questions.sql"):
        """Generate SQL INSERT statements untuk Supabase"""
        sql_lines = []
        
        for q in questions:
            # Escape single quotes
            question_text = q["question_text"].replace("'", "''")
            options_json = json.dumps(q["options"])
            explanation = q.get("explanation", "").replace("'", "''")
            explanation_en = q.get("explanation_en", "").replace("'", "''")
            audio_url = q.get("audio_url", "null")
            if audio_url:
                audio_url = f"'{audio_url}'"
            
            level_hsk = f"'{q['level_hsk']}'" if q.get("level_hsk") else "null"
            level_tocfl = f"'{q['level_tocfl']}'" if q.get("level_tocfl") else "null"
            term_traditional = f"'{q.get('term_traditional', '')}'" if q.get("term_traditional") else "null"
            pinyin = f"'{q['pinyin']}'" if q.get("pinyin") else "null"
            
            sql = f"""INSERT INTO question_bank_hsk_tocfl (id, exam_type, level_hsk, level_tocfl, skill, question_text, term_traditional, pinyin, audio_url, options, correct_answer, explanation, explanation_en, created_at) VALUES ('{q['id']}', '{q['exam_type']}', {level_hsk}, {level_tocfl}, '{q['skill']}', '{question_text}', {term_traditional}, {pinyin}, {audio_url}, '{options_json}', '{q['correct_answer']}', '{explanation}', '{explanation_en}', NOW());"""
            sql_lines.append(sql)
        
        sql_path = OUTPUT_DIR / filename
        with open(sql_path, "w", encoding="utf-8") as f:
            f.write("\n".join(sql_lines))
        
        print(f"📝 SQL inserts saved: {sql_path}")
        return sql_path
    
    def print_summary(self):
        """Print ringkasan hasil generate"""
        print("\n" + "="*50)
        print("📊 GENERATION SUMMARY")
        print("="*50)
        print(f"Total generated: {self.stats['generated']}")
        print(f"Passed curation: {self.stats['passed_curation']}")
        print(f"Failed curation: {self.stats['failed_curation']}")
        print(f"Auto-fixed: {self.stats['fixed']}")
        print(f"Quality pass rate: {self.stats['passed_curation']/self.stats['generated']*100:.1f}%")
        print("="*50)


# ============================================
# MAIN EXECUTION
# ============================================

async def main():
    print("🚀 CSCAGateway - HSK/TOCFL Question Generator")
    print("="*50)
    
    generator = HSKQuestionGenerator()
    
    # Generate soal
    print("\n📝 Generating HSK Level 1 questions...")
    hsk1_questions = generator.generate_hsk1_questions(500)
    
    print("\n📝 Generating HSK Level 2 questions...")
    hsk2_questions = generator.generate_hsk2_questions(500)
    
    print("\n📝 Generating TOCFL A1 questions...")
    tocfl_questions = generator.generate_tocfl_a1_questions(300)
    
    # Gabungkan semua
    all_questions = hsk1_questions + hsk2_questions + tocfl_questions
    
    # Generate audio (async)
    print("\n🎤 Generating audio files (this may take a few minutes)...")
    all_questions = await generator.generate_audio_batch(all_questions)
    
    # Save outputs
    generator.save_to_json(all_questions, "all_questions.json")
    generator.save_to_json(hsk1_questions, "hsk1_questions.json")
    generator.save_to_json(hsk2_questions, "hsk2_questions.json")
    generator.save_to_json(tocfl_questions, "tocfl_a1_questions.json")
    
    # Generate SQL inserts
    generator.generate_sql_inserts(all_questions, "insert_questions.sql")
    
    # Summary
    generator.print_summary()
    
    print(f"\n✅ All files saved to: {OUTPUT_DIR.absolute()}")
    print(f"📁 Audio files: {AUDIO_DIR.absolute()}")
    print("\n🎯 Next steps:")
    print("1. Run SQL in Supabase SQL editor")
    print("2. Upload audio files to Supabase Storage (bucket: 'audio')")
    print("3. Update audio_url paths if needed")


if __name__ == "__main__":
    asyncio.run(main())