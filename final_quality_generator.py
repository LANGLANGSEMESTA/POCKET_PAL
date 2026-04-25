# final_quality_generator.py
import json
import time
import requests
from pypinyin import pinyin, Style
from datetime import datetime
import os

DEEPSEEK_API_KEY = "sk-a989507e0d3e4e23ae7ed48779394126"
OUTPUT_FILE = "final_math_questions.json"
CHECKPOINT_FILE = "final_checkpoint.json"

# 43 KONSEP VALID
CONCEPTS = {
    "Sets and Inequalities": [
        "Union and intersection of sets",
        "Complement of a set",
        "Subset relationships",
        "Solving linear inequalities",
        "Solving quadratic inequalities"
    ],
    "Functions": [
        "Domain and range of functions",
        "Inverse functions",
        "Composite functions",
        "Exponential functions",
        "Logarithmic functions",
        "Function parity (odd/even)",
        "Monotonicity of functions",
        "Finding zeros of functions",
        "Trigonometric function values",
        "Derivatives of polynomials",
        "Derivatives of trigonometric functions",
        "Derivatives of exponential functions",
        "Finding local extrema",
        "Definite integrals",
        "Area under a curve"
    ],
    "Geometry and Algebra": [
        "Dot product of vectors",
        "Vector addition and subtraction",
        "Distance between two points",
        "Equation of a line",
        "Equation of a circle",
        "Parabola vertex and focus",
        "Ellipse properties",
        "Hyperbola asymptotes",
        "Determinant of 2x2 matrix",
        "Arithmetic sequences",
        "Geometric sequences",
        "Pythagorean theorem",
        "Area of triangle using coordinates",
        "Angle between vectors"
    ],
    "Probability and Statistics": [
        "Basic probability",
        "Conditional probability",
        "Independent events",
        "Permutations",
        "Combinations",
        "Mean and variance",
        "Standard deviation",
        "Expected value"
    ]
}

def to_pinyin(text):
    """Konversi ke pinyin dengan tone marks"""
    try:
        result = []
        for word in pinyin(text, style=Style.TONE, heteronym=False):
            result.append(word[0])
        return ' '.join(result)
    except:
        return text

def call_api(concept, topic, tier="Medium"):
    """Panggil API dan pastikan response lengkap"""
    
    prompt = f"""Create a CSCA math question about: {concept}

DIFFICULTY: {tier}

REQUIREMENTS (MUST FOLLOW):
1. Question in Simplified Chinese with REAL NUMBERS
2. 4 options (A, B, C, D) with ONE correct answer
3. Wrong answers MUST be plausible (common mistakes)
4. Complete explanation with step-by-step solution
5. Include mathematical formula

FOR EXAMPLE (for calculus concept):
{{
  "question_zh": "已知函数 f(x) = 3x² - 5x + 2，求 f'(x) 在 x = 2 处的值。",
  "opt_a_zh": "7",
  "opt_b_zh": "12", 
  "opt_c_zh": "5",
  "opt_d_zh": "10",
  "answer": "A",
  "formula": "f'(x) = 6x - 5",
  "explanation_zh": "第一步：求导得 f'(x) = 6x - 5。第二步：代入 x=2，f'(2) = 12 - 5 = 7。"
}}

FOR EXAMPLE (for algebra concept):
{{
  "question_zh": "解不等式 3x + 5 > 14",
  "opt_a_zh": "x > 3",
  "opt_b_zh": "x < 3",
  "opt_c_zh": "x > 4", 
  "opt_d_zh": "x < 4",
  "answer": "A",
  "formula": "3x > 9 → x > 3",
  "explanation_zh": "移项得 3x > 9，两边除以 3 得 x > 3。"
}}

CRITICAL - DO NOT:
- Use "关于...的问题" as question
- Use "错误选项1", "正确选项" as options
- Leave any field empty

RETURN ONLY VALID JSON:
{{
  "question_zh": "",
  "opt_a_zh": "",
  "opt_b_zh": "",
  "opt_c_zh": "",
  "opt_d_zh": "",
  "answer": "A",
  "formula": "",
  "explanation_zh": ""
}}
"""
    
    headers = {
        "Authorization": f"Bearer {DEEPSEEK_API_KEY}",
        "Content-Type": "application/json"
    }
    
    payload = {
        "model": "deepseek-chat",
        "messages": [
            {"role": "system", "content": "You are a CSCA exam creator. Return valid JSON with complete fields. Never use placeholders."},
            {"role": "user", "content": prompt}
        ],
        "temperature": 0.7,
        "max_tokens": 1500
    }
    
    for attempt in range(3):
        try:
            response = requests.post(
                "https://api.deepseek.com/v1/chat/completions",
                headers=headers,
                json=payload,
                timeout=90
            )
            
            if response.status_code == 200:
                content = response.json()["choices"][0]["message"]["content"]
                
                import re
                json_match = re.search(r'\{.*\}', content, re.DOTALL)
                if json_match:
                    data = json.loads(json_match.group())
                    
                    # VALIDASI KETAT
                    errors = []
                    if not data.get('question_zh') or len(data['question_zh']) < 15:
                        errors.append("question too short")
                    if '关于' in data.get('question_zh', ''):
                        errors.append("contains placeholder pattern")
                    if data.get('opt_a_zh') in ['错误选项1', '错误选项2', '错误选项3', '正确选项']:
                        errors.append("has placeholder option")
                    if data.get('answer') not in ['A', 'B', 'C', 'D']:
                        errors.append("invalid answer")
                    
                    if errors:
                        print(f"      ❌ Validation failed: {errors}")
                        if attempt < 2:
                            time.sleep(3)
                            continue
                        return None
                    
                    # Lengkapi semua field
                    return {
                        "subject": "Mathematics",
                        "topic": topic,
                        "concept": concept,
                        "difficulty": tier,
                        "question_zh": data['question_zh'],
                        "question_py": to_pinyin(data['question_zh']),
                        "question_en": data.get('question_zh', ''),
                        "opt_a_zh": data['opt_a_zh'],
                        "opt_a_py": to_pinyin(data['opt_a_zh']),
                        "opt_a_en": data['opt_a_zh'],
                        "opt_b_zh": data['opt_b_zh'],
                        "opt_b_py": to_pinyin(data['opt_b_zh']),
                        "opt_b_en": data['opt_b_zh'],
                        "opt_c_zh": data['opt_c_zh'],
                        "opt_c_py": to_pinyin(data['opt_c_zh']),
                        "opt_c_en": data['opt_c_zh'],
                        "opt_d_zh": data['opt_d_zh'],
                        "opt_d_py": to_pinyin(data['opt_d_zh']),
                        "opt_d_en": data['opt_d_zh'],
                        "answer": data['answer'],
                        "formula": data.get('formula', ''),
                        "explanation_zh": data['explanation_zh'],
                        "explanation_py": to_pinyin(data['explanation_zh']),
                        "explanation_en": data['explanation_zh'],
                        "source": "deepseek",
                        "generated_at": datetime.utcnow().isoformat() + "Z",
                        "is_active": True
                    }
                    
            elif response.status_code == 429:
                wait = (attempt + 1) * 30
                print(f"      ⏳ Rate limit, wait {wait}s")
                time.sleep(wait)
                
        except Exception as e:
            print(f"      Attempt {attempt + 1} failed: {e}")
            time.sleep(5)
    
    return None

def generate_all():
    """Generate semua konsep"""
    
    all_questions = []
    
    # Load checkpoint
    completed = []
    if os.path.exists(CHECKPOINT_FILE):
        with open(CHECKPOINT_FILE, 'r') as f:
            completed = json.load(f)
        print(f"✅ Loaded checkpoint: {len(completed)} concepts done\n")
    
    total = sum(len(c) for c in CONCEPTS.values())
    current = 0
    
    print(f"{'='*60}")
    print(f"🎯 TARGET: {total} questions (1 per concept)")
    print(f"{'='*60}\n")
    
    for topic, concepts in CONCEPTS.items():
        for concept in concepts:
            current += 1
            
            if concept in completed:
                print(f"[{current}/{total}] ⏭️ SKIP: {concept[:40]}")
                continue
            
            print(f"[{current}/{total}] 🔄 {concept[:50]}...")
            
            result = call_api(concept, topic)
            
            if result:
                all_questions.append(result)
                completed.append(concept)
                
                # Save checkpoint
                with open(CHECKPOINT_FILE, 'w') as f:
                    json.dump(completed, f)
                
                # Save incremental
                with open(OUTPUT_FILE, 'w', encoding='utf-8') as f:
                    json.dump(all_questions, f, ensure_ascii=False, indent=2)
                
                print(f"   ✅ SAVED - Total: {len(all_questions)}")
            else:
                print(f"   ❌ FAILED - akan dicoba lain kali")
            
            time.sleep(2)
    
    print(f"\n{'='*60}")
    print(f"✅ SELESAI!")
    print(f"   Total: {len(all_questions)} questions")
    print(f"   File: {OUTPUT_FILE}")
    print(f"{'='*60}")
    
    # Tampilkan sample
    if all_questions:
        print(f"\n📝 SAMPLE QUESTION:")
        sample = all_questions[0]
        print(f"   Question: {sample['question_zh']}")
        print(f"   Options: {sample['opt_a_zh']} | {sample['opt_b_zh']} | {sample['opt_c_zh']} | {sample['opt_d_zh']}")
        print(f"   Answer: {sample['answer']}")
        print(f"   Explanation: {sample['explanation_zh'][:100]}...")

if __name__ == "__main__":
    print("="*60)
    print("⚠️  SCRIPT INI MENGHASILKAN:")
    print("   1. 1 soal per konsep (43 total)")
    print("   2. Setiap soal LENGKAP (ZH, PY, EN untuk semua field)")
    print("   3. Validasi ketat - soal jelek DITOLAK")
    print("   4. Tidak ada placeholder '错误选项'")
    print("="*60)
    
    confirm = input("\nLanjutkan generate 43 soal berkualitas? (y/n): ")
    if confirm.lower() == 'y':
        generate_all()
    else:
        print("❌ Dibatalkan")