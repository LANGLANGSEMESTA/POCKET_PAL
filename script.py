# complete_mandarin_generator_WITH_CHECKPOINT.py

import json
import random
import time
import requests
import hashlib
import os
from typing import Dict, List
from pypinyin import pinyin, Style

# ============================================================
# KONFIGURASI
# ============================================================
DEEPSEEK_API_KEY = "sk-c06da2b220b046b187988232fd926fac"

# FILE CHECKPOINT
CHECKPOINT_FILE = "checkpoint_generator.json"
OUTPUT_FILE = "csca_questions_13k.json"
FAILED_CONCEPTS_FILE = "failed_concepts.json"

# ============================================================
# CHECKPOINT MANAGEMENT
# ============================================================
def load_checkpoint():
    """Load checkpoint jika ada"""
    if os.path.exists(CHECKPOINT_FILE):
        try:
            with open(CHECKPOINT_FILE, 'r', encoding='utf-8') as f:
                checkpoint = json.load(f)
                print(f"✅ Loaded checkpoint: {checkpoint['completed_concepts']} concepts done, {len(checkpoint['saved_questions'])} questions saved")
                return checkpoint
        except:
            pass
    return {
        "completed_concepts": [],      # List konsep yang sudah selesai
        "saved_questions": [],          # Soal yang sudah di-generate
        "last_concept": None,           # Konsep terakhir yang diproses
        "last_variation_index": 0       # Index variasi terakhir
    }

def save_checkpoint(checkpoint):
    """Simpan checkpoint"""
    with open(CHECKPOINT_FILE, 'w', encoding='utf-8') as f:
        json.dump(checkpoint, f, ensure_ascii=False, indent=2)
    print(f"  💾 Checkpoint saved: {len(checkpoint['completed_concepts'])} concepts, {len(checkpoint['saved_questions'])} questions")

def save_questions_incremental(questions, is_final=False):
    """Simpan soal ke file (incremental)"""
    # Load existing jika ada
    existing = []
    if os.path.exists(OUTPUT_FILE) and not is_final:
        try:
            with open(OUTPUT_FILE, 'r', encoding='utf-8') as f:
                existing = json.load(f)
        except:
            pass
    
    # Gabung dan hapus duplikat (based on question_zh)
    all_questions = existing + questions
    seen = set()
    unique_questions = []
    for q in all_questions:
        key = f"{q['question_zh']}_{q['answer']}"
        if key not in seen:
            seen.add(key)
            unique_questions.append(q)
    
    with open(OUTPUT_FILE, 'w', encoding='utf-8') as f:
        json.dump(unique_questions, f, ensure_ascii=False, indent=2)
    
    return len(unique_questions)

def log_failed_concept(concept, reason):
    """Catat konsep yang gagal"""
    failed = []
    if os.path.exists(FAILED_CONCEPTS_FILE):
        try:
            with open(FAILED_CONCEPTS_FILE, 'r', encoding='utf-8') as f:
                failed = json.load(f)
        except:
            pass
    
    failed.append({
        "concept": concept,
        "reason": reason,
        "timestamp": time.strftime("%Y-%m-%d %H:%M:%S")
    })
    
    with open(FAILED_CONCEPTS_FILE, 'w', encoding='utf-8') as f:
        json.dump(failed, f, ensure_ascii=False, indent=2)

# ============================================================
# TRANSLATOR (sama seperti sebelumnya)
# ============================================================
class Translator:
    @staticmethod
    def to_pinyin(text: str) -> str:
        try:
            result = []
            for word in pinyin(text, style=Style.TONE, heteronym=False):
                result.append(word[0])
            return ' '.join(result)
        except:
            return text
    
    @staticmethod
    def to_english_simple(text: str) -> str:
        translations = {
            "求": "Find", "计算": "Calculate", "是多少": "is",
            "公斤": "kg", "米": "m", "秒": "s", "牛顿": "N",
            "汽车": "car", "球": "ball", "火箭": "rocket",
            "加速": "accelerating", "减速": "decelerating",
            "力": "force", "推力": "thrust", "质量": "mass", "加速度": "acceleration",
        }
        result = text
        for ch, en in translations.items():
            result = result.replace(ch, en)
        return result

translator = Translator()

# ============================================================
# MASTER TEMPLATE PROMPT
# ============================================================
def get_master_template_prompt(concept: str, tier: str = "Medium") -> str:
    return f"""
请为以下CSCA考试知识点创建一个主模板：

学科：数学
知识点：{concept}
难度等级：{tier}

输出格式（必须是有效的JSON）：
{{
  "concept": "{concept}",
  "tier": "{tier}",
  "topic": "Functions/Geometry/Probability/Sets",
  "structure": {{
    "question_template": "题目模板，使用{{参数}}作为占位符",
    "formula_template": "公式模板，使用{{参数}}作为占位符",
    "explanation_template": "解析模板，使用{{参数}}作为占位符"
  }},
  "parameter_rules": {{
    "massa": {{"type": "float", "min": 0.1, "max": 10000}},
    "percepatan": {{"type": "float", "min": 0.1, "max": 100}},
    "benda": {{"type": "choice", "options": ["汽车", "球", "火箭"]}}
  }}
}}

要求：所有文本必须是简体中文。只返回JSON。
"""

# ============================================================
# API CALL (dengan retry)
# ============================================================
def call_deepseek(prompt: str, retry_count: int = 0) -> dict:
    headers = {
        "Authorization": f"Bearer {DEEPSEEK_API_KEY}",
        "Content-Type": "application/json"
    }
    payload = {
        "model": "deepseek-chat",
        "messages": [
            {"role": "system", "content": "Return valid JSON only. Content in Simplified Chinese."},
            {"role": "user", "content": prompt}
        ],
        "temperature": 0.7,
        "max_tokens": 2000
    }
    
    max_retries = 3
    for attempt in range(max_retries):
        try:
            response = requests.post(
                "https://api.deepseek.com/v1/chat/completions",
                headers=headers,
                json=payload,
                timeout=60
            )
            if response.status_code == 200:
                content = response.json()["choices"][0]["message"]["content"]
                import re
                json_match = re.search(r'\{.*\}', content, re.DOTALL)
                if json_match:
                    return json.loads(json_match.group())
            elif response.status_code == 429:  # Rate limit
                wait = (attempt + 1) * 30
                print(f"  ⏳ Rate limit, waiting {wait}s...")
                time.sleep(wait)
            else:
                print(f"  API Error {response.status_code}")
        except Exception as e:
            print(f"  Attempt {attempt+1} failed: {e}")
            time.sleep(5)
    
    return None

# ============================================================
# QUESTION GENERATOR
# ============================================================
class QuestionGenerator:
    def __init__(self, master_template: dict):
        self.template = master_template
        self.used_params = set()
    
    def generate(self, count: int = 307, start_index: int = 0) -> List[dict]:
        questions = []
        for i in range(start_index, count):
            params = self._generate_params()
            param_hash = self._hash_params(params)
            if param_hash in self.used_params:
                continue
            self.used_params.add(param_hash)
            
            q = self._render_question(params)
            questions.append(q)
            
            if (i+1) % 50 == 0:
                print(f"    Generated {i+1}/{count}")
        
        return questions
    
    def _generate_params(self) -> dict:
        params = {}
        rules = self.template.get('parameter_rules', {})
        for name, rule in rules.items():
            if rule.get('type') == 'float':
                min_v = rule.get('min', 0)
                max_v = rule.get('max', 100)
                params[name] = round(random.uniform(min_v, max_v), 2)
            elif rule.get('type') == 'choice':
                params[name] = random.choice(rule.get('options', ['A', 'B']))
        
        if 'massa' in params and 'percepatan' in params:
            params['RESULT'] = round(params['massa'] * params['percepatan'], 2)
            params['WRONG1'] = round(params['massa'] + params['percepatan'], 2)
            params['WRONG2'] = round(abs(params['massa'] - params['percepatan']), 2)
            params['WRONG3'] = round(params['massa'] / max(params['percepatan'], 0.1), 2)
        
        return params
    
    def _hash_params(self, params: dict) -> str:
        return hashlib.md5(json.dumps(params, sort_keys=True).encode()).hexdigest()
    
    def _render_question(self, params: dict) -> dict:
        structure = self.template.get('structure', {})
        
        try:
            question_zh = structure.get('question_template', '').format(**params)
        except:
            question_zh = f"关于{self.template.get('concept', '数学')}的问题"
        
        question_py = translator.to_pinyin(question_zh)
        question_en = translator.to_english_simple(question_zh)
        
        try:
            explanation_zh = structure.get('explanation_template', '').format(**params)
        except:
            explanation_zh = f"按照{self.template.get('concept', '数学')}的概念解答"
        
        explanation_py = translator.to_pinyin(explanation_zh)
        explanation_en = translator.to_english_simple(explanation_zh)
        
        # Generate options
        if 'RESULT' in params:
            correct = f"{params['RESULT']} N"
            wrong = [f"{params['WRONG1']} N", f"{params['WRONG2']} N", f"{params['WRONG3']} N"]
        else:
            correct = "正确选项"
            wrong = ["错误选项1", "错误选项2", "错误选项3"]
        
        options = [
            {"text": correct, "is_correct": True},
            {"text": wrong[0], "is_correct": False},
            {"text": wrong[1], "is_correct": False},
            {"text": wrong[2], "is_correct": False}
        ]
        random.shuffle(options)
        
        answer = None
        opt_texts = []
        for i, opt in enumerate(options):
            opt_texts.append(opt['text'])
            if opt['is_correct']:
                answer = ['A', 'B', 'C', 'D'][i]
        
        return {
            "subject": "Mathematics",
            "topic": self.template.get('topic', 'Math'),
            "difficulty": self.template.get('tier', 'Medium'),
            "question_zh": question_zh,
            "question_py": question_py,
            "question_en": question_en,
            "opt_a_zh": opt_texts[0],
            "opt_a_py": translator.to_pinyin(opt_texts[0]),
            "opt_a_en": translator.to_english_simple(opt_texts[0]),
            "opt_b_zh": opt_texts[1],
            "opt_b_py": translator.to_pinyin(opt_texts[1]),
            "opt_b_en": translator.to_english_simple(opt_texts[1]),
            "opt_c_zh": opt_texts[2],
            "opt_c_py": translator.to_pinyin(opt_texts[2]),
            "opt_c_en": translator.to_english_simple(opt_texts[2]),
            "opt_d_zh": opt_texts[3],
            "opt_d_py": translator.to_pinyin(opt_texts[3]),
            "opt_d_en": translator.to_english_simple(opt_texts[3]),
            "answer": answer,
            "explanation_zh": explanation_zh,
            "explanation_py": explanation_py,
            "explanation_en": explanation_en,
            "source": "deepseek",
            "is_active": True,
            "level_hsk": 4,
            "level_tocfl": "B2",
            "term_traditional": None
        }

# ============================================================
# MAIN GENERATOR DENGAN CHECKPOINT
# ============================================================
MATH_CONCEPTS_CSCA = [
    "集合的并集和交集", "集合的补集", "子集关系", "解线性不等式", "解二次不等式",
    "函数的定义域和值域", "反函数的计算", "复合函数求值", "指数函数的增长与衰减",
    "对数函数的性质", "函数的奇偶性", "函数的单调性分析", "求函数的零点",
    "三角函数 sin cos tan 的值", "多项式函数的导数", "三角函数的导数",
    "指数对数函数的导数", "求局部极大值和极小值", "定积分计算", "曲线下面积积分",
    "向量的点积", "向量的加法和减法", "单位向量的计算", "两点间距离", "直线的斜截式方程",
    "圆的标准方程", "抛物线的顶点和焦点", "椭圆的半轴和焦点", "双曲线的渐近线",
    "二阶行列式计算", "等差数列第n项", "等比数列第n项", "勾股定理的应用",
    "用坐标求三角形面积", "两向量夹角的余弦",
    "基本概率计算", "条件概率", "独立事件的概率", "排列数计算", "组合数计算",
    "均值和方差的计算", "标准差", "期望值的计算"
]

def generate_all_questions_with_checkpoint():
    """Generate dengan checkpoint - bisa lanjut jika terputus"""
    
    # Load checkpoint
    checkpoint = load_checkpoint()
    all_questions = checkpoint['saved_questions']
    completed_concepts = set(checkpoint['completed_concepts'])
    
    total_concepts = len(MATH_CONCEPTS_CSCA)
    questions_per_concept = 307
    
    print(f"\n🚀 Target: {total_concepts} concepts × {questions_per_concept} questions = ~13.200 total")
    print(f"📌 Already completed: {len(completed_concepts)} concepts, {len(all_questions)} questions")
    print("="*60)
    
    for i, concept in enumerate(MATH_CONCEPTS_CSCA, 1):
        # Skip jika sudah selesai
        if concept in completed_concepts:
            print(f"\n[{i}/{total_concepts}] ⏭️ SKIP: {concept[:40]} (already done)")
            continue
        
        print(f"\n[{i}/{total_concepts}] 🔄 Processing: {concept[:40]}...")
        
        # Get master template
        prompt = get_master_template_prompt(concept)
        template = call_deepseek(prompt)
        
        if not template:
            print(f"  ❌ Failed to get template for {concept}")
            log_failed_concept(concept, "API call failed")
            continue
        
        # Set topic
        if any(w in concept for w in ["集合", "不等式"]):
            template['topic'] = "Sets and Inequalities"
        elif any(w in concept for w in ["函数", "导数", "积分", "极限", "三角函数"]):
            template['topic'] = "Functions"
        elif any(w in concept for w in ["向量", "矩阵", "数列", "几何", "方程", "椭圆", "抛物线"]):
            template['topic'] = "Geometry and Algebra"
        else:
            template['topic'] = "Probability and Statistics"
        
        # Generate variations
        generator = QuestionGenerator(template)
        variations = generator.generate(count=questions_per_concept)
        
        if variations:
            all_questions.extend(variations)
            
            # Update checkpoint
            checkpoint['completed_concepts'].append(concept)
            checkpoint['saved_questions'] = all_questions
            checkpoint['last_concept'] = concept
            
            # Save checkpoint dan file output
            save_checkpoint(checkpoint)
            total_saved = save_questions_incremental(variations)
            
            print(f"  ✅ Generated {len(variations)} questions (Total: {total_saved})")
        else:
            print(f"  ❌ Failed to generate variations")
            log_failed_concept(concept, "Variation generation failed")
        
        # Delay antar API calls
        time.sleep(2)
    
    # Final save
    save_questions_incremental([], is_final=True)
    
    print(f"\n🎉 COMPLETE!")
    print(f"   Total questions: {len(all_questions)}")
    print(f"   Success concepts: {len(checkpoint['completed_concepts'])}/{total_concepts}")
    
    # Hapus checkpoint jika sudah selesai semua
    if len(checkpoint['completed_concepts']) == total_concepts:
        os.remove(CHECKPOINT_FILE)
        print(f"   Checkpoint file removed (all done)")
    
    return all_questions

# ============================================================
# RESUME FUNCTION (jika ingin lanjut dari checkpoint)
# ============================================================
def resume_from_checkpoint():
    """Resume dari checkpoint terakhir"""
    if os.path.exists(CHECKPOINT_FILE):
        print("\n📌 Checkpoint found! Resuming from last save...")
        return generate_all_questions_with_checkpoint()
    else:
        print("\n📌 No checkpoint found. Starting fresh...")
        return generate_all_questions_with_checkpoint()

# ============================================================
# EKSEKUSI
# ============================================================
if __name__ == "__main__":
    print("="*60)
    print("🎯 CSCA QUESTION GENERATOR (WITH CHECKPOINT)")
    print("   Target: ~13.200 questions")
    print("   Feature: Auto-resume if interrupted")
    print("="*60)
    
    if DEEPSEEK_API_KEY == "sk-your-api-key-here":
        print("\n⚠️  Set your DeepSeek API Key first!")
        print("   Edit variable DEEPSEEK_API_KEY di baris 23")
        exit(1)
    
    # Jalankan dengan checkpoint
    questions = resume_from_checkpoint()
    
    print(f"\n✅ DONE! Final output: {OUTPUT_FILE}")
    print(f"   Total questions: {len(questions)}")
    
    # Tampilkan sample
    if questions:
        print(f"\n📝 Sample question:")
        sample = questions[0]
        print(f"   subject: {sample['subject']}")
        print(f"   topic: {sample['topic']}")
        print(f"   difficulty: {sample['difficulty']}")
        print(f"   question_zh: {sample['question_zh'][:80]}...")
        print(f"   answer: {sample['answer']}")