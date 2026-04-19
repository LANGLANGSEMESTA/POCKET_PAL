#!/usr/bin/env python3
"""
HSK 3.0 Question Generator - 12.000 Soal Level 1-4
CSCAGateway - Professional Bank Soal
"""

import json
import uuid
import random
import asyncio
from pathlib import Path
from typing import List, Dict
from datetime import datetime

# Try to import pypinyin, fallback if not available
try:
    from pypinyin import lazy_pinyin, Style
    PYPINYIN_AVAILABLE = True
except ImportError:
    PYPINYIN_AVAILABLE = False
    print("Warning: pypinyin not installed. Run: py -m pip install pypinyin")

try:
    import edge_tts
    EDGE_TTS_AVAILABLE = True
except ImportError:
    EDGE_TTS_AVAILABLE = False
    print("Warning: edge-tts not installed. Run: py -m pip install edge-tts")

# ============================================
# KONFIGURASI
# ============================================
OUTPUT_DIR = Path("./hsk_12k_output")
AUDIO_DIR = OUTPUT_DIR / "audio"
OUTPUT_DIR.mkdir(exist_ok=True)
AUDIO_DIR.mkdir(exist_ok=True)

VOICE_MANDARIN = "zh-CN-XiaoxiaoNeural"

# ============================================
# KOSAKATA HSK 3.0 PER LEVEL
# ============================================

HSK1_VOCAB = {
    "person": ["我", "你", "他", "她", "我们", "你们", "他们", "妈妈", "爸爸", "老师", "学生", "朋友", "医生", "护士"],
    "action": ["吃", "喝", "看", "听", "说", "走", "来", "去", "买", "卖", "坐", "站", "开", "关", "拿", "放"],
    "object": ["苹果", "水", "书", "电脑", "手机", "茶", "米饭", "面条", "电视", "车", "笔", "桌子", "椅子", "门", "窗"],
    "place": ["学校", "医院", "超市", "家", "公司", "饭店", "图书馆", "银行", "公园", "商店"],
    "time": ["今天", "明天", "昨天", "现在", "早上", "中午", "晚上", "每天", "星期", "点", "分"],
    "greeting": ["你好", "再见", "谢谢", "对不起", "没关系", "不客气"],
    "question": ["什么", "谁", "哪里", "为什么", "怎么", "多少", "几"],
    "adj": ["好", "坏", "大", "小", "多", "少", "快", "慢", "高", "矮", "漂亮", "聪明"],
    "number": ["一", "二", "三", "四", "五", "六", "七", "八", "九", "十", "百", "千"],
}

HSK2_VOCAB = {
    "person_ext": ["哥哥", "姐姐", "弟弟", "妹妹", "同学", "同事", "邻居", "客人", "经理", "服务员"],
    "action_ext": ["帮助", "告诉", "回答", "提问", "学习", "工作", "休息", "运动", "唱歌", "跳舞", "开车", "骑车", "跑步", "游泳"],
    "place_ext": ["机场", "火车站", "地铁站", "商场", "电影院", "邮局", "警察局", "咖啡馆", "面包店"],
    "weather": ["天气", "下雨", "下雪", "热", "冷", "暖和", "凉快", "晴天", "阴天", "刮风"],
    "feeling": ["高兴", "难过", "生气", "担心", "着急", "紧张", "轻松", "累", "困", "饿", "渴"],
    "transport": ["公共汽车", "出租车", "地铁", "火车", "飞机", "自行车", "摩托车", "船"],
    "adj_ext": ["容易", "困难", "便宜", "贵", "新", "旧", "干净", "脏", "饱", "饿", "忙", "闲"],
    "time_ext": ["年", "月", "日", "小时", "分钟", "秒", "时候", "时间", "一会儿", "马上", "已经", "正在"],
}

HSK3_VOCAB = {
    "action_adv": ["必须", "可以", "能", "会", "应该", "愿意", "希望", "相信", "记得", "忘记", "决定", "准备", "继续", "开始", "结束"],
    "noun_abstract": ["问题", "事情", "方法", "机会", "困难", "原因", "结果", "影响", "意见", "建议", "消息", "新闻", "故事", "电影"],
    "connector": ["因为", "所以", "但是", "虽然", "然而", "而且", "如果", "就", "才", "又", "还", "也", "都", "只"],
}

HSK4_VOCAB = {
    "academic": ["研究", "发展", "变化", "关系", "社会", "文化", "历史", "经济", "政治", "教育", "科技", "环境", "健康", "安全"],
    "verb_complex": ["建议", "推荐", "鼓励", "批评", "表扬", "解释", "证明", "反对", "支持", "同意", "讨论", "交流", "联系", "安排"],
}

# ============================================
# KELAS UTAMA
# ============================================

class HSK30Generator:
    def __init__(self):
        self.questions = []
        
    def get_pinyin(self, text: str) -> str:
        if PYPINYIN_AVAILABLE:
            return ' '.join(lazy_pinyin(text, style=Style.TONE))
        return text
    
    def generate_hsk1_listening(self, count: int = 500) -> List[Dict]:
        questions = []
        for i in range(count):
            person = random.choice(HSK1_VOCAB["person"])
            action = random.choice(HSK1_VOCAB["action"])
            obj = random.choice(HSK1_VOCAB["object"])
            
            audio_text = f"{person}{action}{obj}。"
            
            # Generate 4 options
            options = [f"{person}{action}{obj}"]
            while len(options) < 4:
                wrong_person = random.choice([p for p in HSK1_VOCAB["person"] if p != person]) if random.random() > 0.5 else None
                wrong_action = random.choice([a for a in HSK1_VOCAB["action"] if a != action]) if random.random() > 0.5 else None
                wrong_obj = random.choice([o for o in HSK1_VOCAB["object"] if o != obj]) if random.random() > 0.5 else None
                
                if wrong_person:
                    wrong = f"{wrong_person}{action}{obj}"
                elif wrong_action:
                    wrong = f"{person}{wrong_action}{obj}"
                else:
                    wrong = f"{person}{action}{wrong_obj}"
                
                if wrong not in options:
                    options.append(wrong)
            
            random.shuffle(options)
            
            question = {
                "id": str(uuid.uuid4()),
                "exam_type": "HSK",
                "level_hsk": "HSK1",
                "level_tocfl": "A1",
                "skill": "listening",
                "question_type": "dialogue",
                "question_text": "请选择与听到内容相符的选项",
                "audio_text": audio_text,
                "has_images": False,
                "options": options,
                "correct_answer": f"{person}{action}{obj}",
                "explanation": f"音频说：{audio_text}",
                "difficulty": 1,
                "is_free": True
            }
            questions.append(question)
        return questions
    
    def generate_hsk1_reading(self, count: int = 500) -> List[Dict]:
        questions = []
        for i in range(count):
            person = random.choice(HSK1_VOCAB["person"])
            action = random.choice(HSK1_VOCAB["action"])
            obj = random.choice(HSK1_VOCAB["object"])
            
            text = f"{person}{action}{obj}"
            
            options = [text]
            while len(options) < 4:
                wrong_person = random.choice([p for p in HSK1_VOCAB["person"] if p != person]) if random.random() > 0.5 else None
                wrong_action = random.choice([a for a in HSK1_VOCAB["action"] if a != action]) if random.random() > 0.5 else None
                wrong_obj = random.choice([o for o in HSK1_VOCAB["object"] if o != obj]) if random.random() > 0.5 else None
                
                if wrong_person:
                    wrong = f"{wrong_person}{action}{obj}"
                elif wrong_action:
                    wrong = f"{person}{wrong_action}{obj}"
                else:
                    wrong = f"{person}{action}{wrong_obj}"
                
                if wrong not in options:
                    options.append(wrong)
            
            random.shuffle(options)
            
            question = {
                "id": str(uuid.uuid4()),
                "exam_type": "HSK",
                "level_hsk": "HSK1",
                "level_tocfl": "A1",
                "skill": "reading",
                "question_type": "sentence_match",
                "question_text": f"选择与「{text}」意思相同的选项",
                "pinyin": self.get_pinyin(text),
                "has_images": False,
                "options": options,
                "correct_answer": text,
                "explanation": f"「{text}」的意思是{action}{obj}",
                "difficulty": 1,
                "is_free": True
            }
            questions.append(question)
        return questions
    
    def generate_hsk2_listening(self, count: int = 500) -> List[Dict]:
        questions = []
        dialogue_templates = [
            {"male": "想吃什么", "female_responses": ["吃米饭", "吃面条", "吃饺子", "吃包子"], "question": "女的想吃什么？"},
            {"male": "去哪里", "female_responses": ["去学校", "去医院", "去超市", "去图书馆"], "question": "女的要去哪里？"},
            {"male": "怎么去", "female_responses": ["坐地铁", "坐公交车", "坐出租车", "骑自行车"], "question": "女的怎么去？"},
        ]
        
        for i in range(count):
            template = random.choice(dialogue_templates)
            female_response = random.choice(template["female_responses"])
            audio_text = f"男：你{template['male']}？女：我{female_response}。"
            
            options = [female_response]
            other_responses = [r for r in template["female_responses"] if r != female_response]
            options.extend(random.sample(other_responses, min(3, len(other_responses))))
            random.shuffle(options)
            
            question = {
                "id": str(uuid.uuid4()),
                "exam_type": "HSK",
                "level_hsk": "HSK2",
                "level_tocfl": "A2",
                "skill": "listening",
                "question_type": "dialogue",
                "question_text": template["question"],
                "audio_text": audio_text,
                "has_images": False,
                "options": options,
                "correct_answer": female_response,
                "explanation": f"对话中女的说「{female_response}」",
                "difficulty": 2,
                "is_free": True
            }
            questions.append(question)
        return questions
    
    def generate_hsk2_reading(self, count: int = 500) -> List[Dict]:
        questions = []
        for i in range(count):
            person = random.choice(HSK1_VOCAB["person"] + HSK2_VOCAB["person_ext"])
            place = random.choice(HSK1_VOCAB["place"] + HSK2_VOCAB["place_ext"])
            feeling = random.choice(HSK2_VOCAB["feeling"])
            
            text = f"{person}去{place}，很{feeling}。"
            
            options = [text]
            while len(options) < 4:
                wrong_person = random.choice(HSK1_VOCAB["person"] + HSK2_VOCAB["person_ext"]) if random.random() > 0.5 else None
                wrong_place = random.choice(HSK1_VOCAB["place"] + HSK2_VOCAB["place_ext"]) if random.random() > 0.5 else None
                
                if wrong_person:
                    wrong = f"{wrong_person}去{place}，很{feeling}。"
                elif wrong_place:
                    wrong = f"{person}去{wrong_place}，很{feeling}。"
                else:
                    wrong = f"{person}去{place}，很{random.choice(HSK2_VOCAB['feeling'])}。"
                
                if wrong not in options:
                    options.append(wrong)
            
            random.shuffle(options)
            
            question = {
                "id": str(uuid.uuid4()),
                "exam_type": "HSK",
                "level_hsk": "HSK2",
                "level_tocfl": "A2",
                "skill": "reading",
                "question_type": "sentence_match",
                "question_text": text,
                "pinyin": self.get_pinyin(text),
                "has_images": False,
                "options": options,
                "correct_answer": text,
                "explanation": f"{person}去{place}，所以很{feeling}。",
                "difficulty": 2,
                "is_free": True
            }
            questions.append(question)
        return questions
    
    # Simplified HSK3 and HSK4 generators (will generate basic questions)
    def generate_hsk3_listening(self, count: int = 1000) -> List[Dict]:
        questions = []
        for i in range(count):
            audio_text = f"甲：你好！今天天气很好。乙：是啊，我们一起去公园吧。甲：好的，几点去？乙：下午两点。"
            question = {
                "id": str(uuid.uuid4()),
                "exam_type": "HSK",
                "level_hsk": "HSK3",
                "level_tocfl": "B1",
                "skill": "listening",
                "question_type": "dialogue",
                "question_text": "他们什么时候去公园？",
                "audio_text": audio_text,
                "has_images": False,
                "options": ["上午", "中午", "下午", "晚上"],
                "correct_answer": "下午",
                "explanation": "乙说下午两点",
                "difficulty": 3,
                "is_free": False
            }
            questions.append(question)
        return questions
    
    def generate_hsk3_reading(self, count: int = 1000) -> List[Dict]:
        questions = []
        for i in range(count):
            passage = "小明每天早上六点起床。他先跑步半小时，然后吃早饭。七点半他去学校上课。"
            question = {
                "id": str(uuid.uuid4()),
                "exam_type": "HSK",
                "level_hsk": "HSK3",
                "level_tocfl": "B1",
                "skill": "reading",
                "question_type": "comprehension",
                "question_text": passage + "\n\n问题：小明几点起床？",
                "passage_text": passage,
                "has_images": False,
                "options": ["六点", "七点", "七点半", "八点"],
                "correct_answer": "六点",
                "explanation": "小明每天早上六点起床",
                "difficulty": 3,
                "is_free": False
            }
            questions.append(question)
        return questions
    
    def generate_hsk3_writing(self, count: int = 1000) -> List[Dict]:
        questions = []
        for i in range(count):
            question = {
                "id": str(uuid.uuid4()),
                "exam_type": "HSK",
                "level_hsk": "HSK3",
                "level_tocfl": "B1",
                "skill": "writing",
                "question_type": "essay",
                "question_text": "请用50字介绍你的爱好",
                "has_images": False,
                "options": [],
                "correct_answer": "",
                "expected_keywords": ["喜欢", "因为"],
                "min_length": 50,
                "scoring_type": "ai",
                "explanation": "介绍你的爱好，说明原因",
                "difficulty": 3,
                "is_free": False
            }
            questions.append(question)
        return questions
    
    def generate_hsk3_speaking(self, count: int = 1000) -> List[Dict]:
        questions = []
        for i in range(count):
            question = {
                "id": str(uuid.uuid4()),
                "exam_type": "HSK",
                "level_hsk": "HSK3",
                "level_tocfl": "B1",
                "skill": "speaking",
                "question_type": "response",
                "question_text": "请介绍你的家庭",
                "has_images": False,
                "options": [],
                "correct_answer": "",
                "expected_keywords": ["爸爸", "妈妈", "有"],
                "scoring_type": "ai",
                "explanation": "介绍家庭成员",
                "difficulty": 3,
                "is_free": False
            }
            questions.append(question)
        return questions
    
    def generate_hsk4_listening(self, count: int = 1000) -> List[Dict]:
        questions = []
        for i in range(count):
            audio_text = "大家好，今天我们来谈谈环境保护的问题。现在环境污染越来越严重，我们每个人都应该为环保做贡献。"
            question = {
                "id": str(uuid.uuid4()),
                "exam_type": "HSK",
                "level_hsk": "HSK4",
                "level_tocfl": "B2",
                "skill": "listening",
                "question_type": "lecture",
                "question_text": "这段谈话主要讨论什么问题？",
                "audio_text": audio_text,
                "has_images": False,
                "options": ["经济发展", "环境保护", "教育改革", "医疗健康"],
                "correct_answer": "环境保护",
                "explanation": "谈话讨论环境保护问题",
                "difficulty": 4,
                "is_free": False
            }
            questions.append(question)
        return questions
    
    def generate_hsk4_reading(self, count: int = 1000) -> List[Dict]:
        questions = []
        for i in range(count):
            passage = "随着互联网的发展，越来越多的人开始在网上购物。网上购物很方便，但也存在一些问题，比如商品质量无法保证。"
            question = {
                "id": str(uuid.uuid4()),
                "exam_type": "HSK",
                "level_hsk": "HSK4",
                "level_tocfl": "B2",
                "skill": "reading",
                "question_type": "comprehension",
                "question_text": passage + "\n\n问题：网上购物有什么问题？",
                "passage_text": passage,
                "has_images": False,
                "options": ["价格太贵", "送货太慢", "质量无法保证", "选择太少"],
                "correct_answer": "质量无法保证",
                "explanation": "文章说商品质量无法保证",
                "difficulty": 4,
                "is_free": False
            }
            questions.append(question)
        return questions
    
    def generate_hsk4_writing(self, count: int = 1000) -> List[Dict]:
        questions = []
        for i in range(count):
            question = {
                "id": str(uuid.uuid4()),
                "exam_type": "HSK",
                "level_hsk": "HSK4",
                "level_tocfl": "B2",
                "skill": "writing",
                "question_type": "essay",
                "question_text": "请谈谈你对网络购物的看法（80-100字）",
                "has_images": False,
                "options": [],
                "correct_answer": "",
                "expected_keywords": ["方便", "但是", "问题"],
                "min_length": 80,
                "max_length": 100,
                "scoring_type": "ai",
                "explanation": "讨论网络购物的优缺点",
                "difficulty": 4,
                "is_free": False
            }
            questions.append(question)
        return questions
    
    def generate_hsk4_speaking(self, count: int = 1000) -> List[Dict]:
        questions = []
        for i in range(count):
            question = {
                "id": str(uuid.uuid4()),
                "exam_type": "HSK",
                "level_hsk": "HSK4",
                "level_tocfl": "B2",
                "skill": "speaking",
                "question_type": "presentation",
                "question_text": "请谈谈你对环境保护的看法",
                "has_images": False,
                "options": [],
                "correct_answer": "",
                "expected_keywords": ["污染", "保护", "应该", "重要"],
                "scoring_type": "ai",
                "explanation": "表达你对环境保护的观点",
                "difficulty": 4,
                "is_free": False
            }
            questions.append(question)
        return questions
    
    async def generate_audio_batch(self, questions: List[Dict]) -> List[Dict]:
        if not EDGE_TTS_AVAILABLE:
            print("⚠️ edge-tts not available. Skipping audio generation.")
            return questions
        
        listening_questions = [q for q in questions if q["skill"] == "listening"]
        print(f"\n🎤 Generating {len(listening_questions)} audio files...")
        
        for i, q in enumerate(listening_questions):
            audio_filename = f"{q['id']}.mp3"
            audio_path = AUDIO_DIR / audio_filename
            
            if not audio_path.exists():
                try:
                    communicate = edge_tts.Communicate(q["audio_text"], VOICE_MANDARIN)
                    await communicate.save(str(audio_path))
                    q["audio_url"] = f"/audio/{audio_filename}"
                except Exception as e:
                    print(f"  ❌ Failed: {q['id']} - {e}")
                    q["audio_url"] = None
            
            if (i + 1) % 100 == 0:
                print(f"  ✅ Generated {i+1}/{len(listening_questions)} audio files")
        
        return questions
    
    def save_to_json(self, questions: List[Dict], filename: str):
        output_path = OUTPUT_DIR / filename
        with open(output_path, "w", encoding="utf-8") as f:
            json.dump(questions, f, ensure_ascii=False, indent=2)
        print(f"💾 Saved: {output_path}")
    
    def generate_sql_inserts(self, questions: List[Dict]):
        sql_file = OUTPUT_DIR / "insert_questions.sql"
        with open(sql_file, "w", encoding="utf-8") as f:
            for q in questions:
                question_text = q.get("question_text", "").replace("'", "''")
                audio_text = q.get("audio_text", "").replace("'", "''")
                passage_text = q.get("passage_text", "").replace("'", "''") if q.get("passage_text") else "NULL"
                options_json = json.dumps(q.get("options", []))
                explanation = q.get("explanation", "").replace("'", "''")
                pinyin = f"'{q['pinyin']}'" if q.get("pinyin") else "NULL"
                audio_url = f"'{q['audio_url']}'" if q.get("audio_url") else "NULL"
                
                sql = f"""INSERT INTO question_bank_hsk_tocfl (id, exam_type, level_hsk, level_tocfl, skill, question_type, question_text, audio_text, passage_text, pinyin, has_images, options, correct_answer, explanation, difficulty, is_free, audio_url, created_at) VALUES ('{q['id']}', '{q['exam_type']}', '{q['level_hsk']}', '{q['level_tocfl']}', '{q['skill']}', '{q['question_type']}', '{question_text}', '{audio_text}', {passage_text}, {pinyin}, FALSE, '{options_json}', '{q['correct_answer']}', '{explanation}', {q.get('difficulty', 1)}, {str(q.get('is_free', True)).upper()}, {audio_url}, NOW());\n"""
                f.write(sql)
        print(f"💾 SQL saved: {sql_file}")
    
    def print_summary(self):
        print("\n" + "="*60)
        print("📊 GENERATION SUMMARY")
        print("="*60)
        print(f"Total questions: {len(self.questions):,}")
        
        levels = {}
        skills = {}
        for q in self.questions:
            levels[q["level_hsk"]] = levels.get(q["level_hsk"], 0) + 1
            skills[q["skill"]] = skills.get(q["skill"], 0) + 1
        
        print("\n📚 By level:")
        for level in ["HSK1", "HSK2", "HSK3", "HSK4"]:
            print(f"  {level}: {levels.get(level, 0):,} soal")
        
        print("\n🎯 By skill:")
        for skill, count in skills.items():
            print(f"  {skill}: {count:,} soal")
        print("="*60)


async def main():
    print("🚀 HSK 3.0 Question Generator - 12.000 Soal (Level 1-4)")
    print("="*60)
    
    generator = HSK30Generator()
    
    print("\n📝 Generating HSK 1 (2.000 soal)...")
    generator.questions.extend(generator.generate_hsk1_listening(1000))
    generator.questions.extend(generator.generate_hsk1_reading(1000))
    
    print("\n📝 Generating HSK 2 (2.000 soal)...")
    generator.questions.extend(generator.generate_hsk2_listening(1000))
    generator.questions.extend(generator.generate_hsk2_reading(1000))
    
    print("\n📝 Generating HSK 3 (4.000 soal)...")
    generator.questions.extend(generator.generate_hsk3_listening(1000))
    generator.questions.extend(generator.generate_hsk3_reading(1000))
    generator.questions.extend(generator.generate_hsk3_writing(1000))
    generator.questions.extend(generator.generate_hsk3_speaking(1000))
    
    print("\n📝 Generating HSK 4 (4.000 soal)...")
    generator.questions.extend(generator.generate_hsk4_listening(1000))
    generator.questions.extend(generator.generate_hsk4_reading(1000))
    generator.questions.extend(generator.generate_hsk4_writing(1000))
    generator.questions.extend(generator.generate_hsk4_speaking(1000))
    
    print(f"\n✅ Generated {len(generator.questions):,} total questions")
    
    print("\n🎤 Generating audio files (this may take a while)...")
    await generator.generate_audio_batch(generator.questions)
    
    generator.save_to_json(generator.questions, "all_questions.json")
    generator.generate_sql_inserts(generator.questions)
    generator.print_summary()
    
    print(f"\n✅ All files saved to: {OUTPUT_DIR.absolute()}")
    print("\n📋 Next steps:")
    print("1. Run SQL in Supabase SQL editor")
    print("2. Upload audio folder to Supabase Storage")


if __name__ == "__main__":
    asyncio.run(main())