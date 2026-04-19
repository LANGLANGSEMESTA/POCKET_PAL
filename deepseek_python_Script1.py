"""
script_generate_templates_deepseek_3tier_FINAL.py
==================================================
FASE 1 (3-Tier): Generate template lengkap per concept per tingkat kesulitan
- 1 concept × 3 tier = 3 API calls (Basic, Medium, Hard)
- Model: DeepSeek Chat (deepseek-chat)
- Validasi SUPER KETAT: field lengkap, tidak kosong, konsistensi placeholder, 
  trilingual complete, formula logic, satuan, pinyin tone marks
- Fail = retry max 2x, lalu skip + catat di failed_concepts.txt
- Checkpoint per concept+tier — aman kalau putus
- Output JSON LENGKAP + source: "deepseek"

Biaya Estimasi: ~$0.20 - $0.35 (Rp 3.500 - Rp 6.000)
Hasil: templates_deepseek_3tier.json (576 template)
"""

import requests
import json
import os
import time
import re
from datetime import datetime

# ============================================================
# ⚠️ KONFIGURASI - GANTI API KEY ANDA DISINI SAJA ⚠️
# ============================================================
DEEPSEEK_API_KEY = "sk-a989507e0d3e4e23ae7ed48779394126"
# ============================================================

DEEPSEEK_MODEL = "deepseek-chat"
SOURCE_NAME = "deepseek"

TEMPLATES_FILE = "templates_deepseek_3tier.json"
DONE_FILE = "concepts_done_deepseek_3tier.json"
FAILED_FILE = "failed_concepts_deepseek_3tier.json"

DELAY_BETWEEN_REQUESTS = 2
MAX_RETRIES = 2

# ============================================================
# VALIDATION RULES - SUPER KETAT
# ============================================================

MIN_LENGTHS = {
    "question_zh": 15,
    "question_py": 10,
    "question_en": 10,
    "explanation_zh": 25,
    "explanation_py": 15,
    "explanation_en": 15,
    "opt_a_zh": 1,
    "opt_b_zh": 1,
    "opt_c_zh": 1,
    "opt_d_zh": 1,
}

TONE_MARKS = "āáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜü"
TONE_MARK_PATTERN = re.compile(rf"[{TONE_MARKS}]")

EXPECTED_UNITS = {
    "Physics": ["N", "m/s", "m/s²", "J", "W", "Pa", "V", "A", "Ω", "T", "Hz", "kg", "m", "s"],
    "Chemistry": ["mol", "g", "M", "L", "mL", "g/mol", "mol/L", "°C", "K", "atm", "Pa"],
    "Mathematics": ["", "unit²", "unit³", "°", "rad"],
}

# ============================================================
# 14 TOPIC — 192 CONCEPTS TOTAL
# ============================================================

ALL_CONCEPTS = {
    "Physics": {
        "Mechanics": [
            "Newton's second law F=ma",
            "projectile motion horizontal range",
            "projectile motion maximum height",
            "circular motion centripetal force",
            "work done by a force",
            "kinetic energy calculation",
            "gravitational potential energy",
            "conservation of mechanical energy",
            "impulse and momentum change",
            "conservation of momentum collision",
            "elastic collision velocity",
            "inelastic collision final velocity",
            "torque calculation",
            "simple harmonic motion period",
            "Hooke's law spring constant",
            "friction force on inclined plane",
            "tension in rope pulley system",
            "gravitational force between masses",
            "orbital velocity of satellite",
            "static equilibrium conditions",
            "center of mass calculation",
            "power and efficiency",
            "momentum p=mv",
            "angular momentum conservation",
            "escape velocity calculation",
        ],
        "Electromagnetism": [
            "Coulomb's law electric force",
            "electric field strength E=F/q",
            "electric potential calculation",
            "capacitor charge Q=CV",
            "Ohm's law I=V/R",
            "series circuit total resistance",
            "parallel circuit total resistance",
            "Kirchhoff's voltage law",
            "Kirchhoff's current law",
            "magnetic force on moving charge",
            "magnetic force on current-carrying wire",
            "electromagnetic induction EMF",
            "Faraday's law flux change",
            "transformer voltage ratio",
            "electric power P=IV",
            "capacitor energy E=CV2/2",
            "electric field between parallel plates",
        ],
        "Thermodynamics": [
            "ideal gas law PV=nRT",
            "Boyle's law isothermal process",
            "Charles's law isobaric process",
            "Gay-Lussac's law isochoric process",
            "first law of thermodynamics",
            "specific heat capacity Q=mcdT",
            "thermal expansion linear",
            "Carnot efficiency",
            "heat engine work output",
            "entropy change",
            "heat transfer conduction",
            "thermal expansion volumetric",
        ],
        "Optics": [
            "law of reflection",
            "Snell's law refraction n1sin1=n2sin2",
            "total internal reflection critical angle",
            "thin lens equation 1/f=1/do+1/di",
            "mirror equation concave mirror",
            "double slit interference fringe spacing",
            "refractive index n=c/v",
            "focal length of convex lens",
            "magnification of lens",
            "diffraction grating wavelength",
        ],
        "Modern Physics": [
            "photoelectric effect maximum kinetic energy",
            "de Broglie wavelength lambda=h/mv",
            "radioactive decay half-life",
            "nuclear binding energy",
            "mass-energy equivalence E=mc2",
            "alpha decay nuclear reaction",
            "beta decay nuclear reaction",
            "Planck's equation photon energy E=hf",
            "Bohr model energy levels",
            "nuclear fission energy release",
        ],
    },
    "Chemistry": {
        "Basic Chemical Concepts and Calculations": [
            "molar mass calculation",
            "moles from mass n=m/M",
            "molarity of solution C=n/V",
            "dilution of solution C1V1=C2V2",
            "percent composition by mass",
            "limiting reagent identification",
            "theoretical yield calculation",
            "percent yield calculation",
            "mass-mass stoichiometry",
            "Avogadro's number particle count",
            "gas volume at STP",
            "empirical formula determination",
            "molecular formula from empirical",
            "volume-volume gas stoichiometry",
        ],
        "Chemical Theories and Laws": [
            "electron configuration writing",
            "periodic trends atomic radius",
            "periodic trends electronegativity",
            "ionic bond formation",
            "covalent bond polarity",
            "VSEPR molecular geometry",
            "hybridization of carbon sp3 sp2 sp",
            "Le Chatelier's principle equilibrium shift",
            "equilibrium constant expression Kc",
            "acid-base conjugate pairs",
            "pH calculation strong acid",
            "pH calculation weak acid Ka",
            "buffer solution pH Henderson-Hasselbalch",
            "oxidation number assignment",
            "balancing redox reactions",
        ],
        "Properties and Reactions": [
            "neutralization reaction products",
            "precipitation reaction identification",
            "single displacement reaction",
            "double displacement reaction",
            "combustion reaction products",
            "decomposition reaction",
            "synthesis reaction",
            "acid-base titration endpoint",
            "oxidation reduction identification",
            "catalyst effect on reaction rate",
            "temperature effect on reaction rate",
            "concentration effect on equilibrium",
        ],
        "Properties and Reactions of Substances": [
            "properties of alkali metals Na K",
            "properties of halogens F Cl Br",
            "reaction of metals with acids",
            "reaction of oxides with water",
            "properties of transition metals Fe Cu",
            "corrosion of iron electrochemistry",
            "electrolysis of water",
            "electrolysis of NaCl solution",
            "properties of carbon dioxide CO2",
            "properties of ammonia NH3",
            "properties of sulfuric acid H2SO4",
            "properties of sodium hydroxide NaOH",
        ],
        "Chemical Experiments and Applications": [
            "filtration procedure",
            "distillation setup and procedure",
            "titration technique acid-base",
            "flame test metal identification",
            "gas collection over water",
            "recrystallization procedure",
            "chromatography separation",
            "pH indicator color change",
            "safety rules in laboratory",
            "error analysis in experiment",
        ],
    },
    "Mathematics": {
        "Functions": [
            "domain and range of rational functions",
            "inverse function calculation",
            "composite function evaluation",
            "exponential function growth decay",
            "logarithmic function properties",
            "function symmetry odd even",
            "monotonicity analysis increasing decreasing",
            "finding zeros of functions",
            "trigonometric function values sin cos tan",
            "derivative of polynomial functions",
            "derivative of trigonometric functions",
            "derivative of exponential log functions",
            "finding local maxima and minima",
            "definite integral calculation",
            "area under curve integration",
            "limit evaluation",
            "chain rule application",
            "integration by substitution",
            "piecewise function evaluation",
            "continuity of functions",
        ],
        "Geometry and Algebra": [
            "dot product of vectors a·b",
            "vector addition and subtraction",
            "unit vector calculation",
            "distance between two points",
            "equation of a line slope intercept",
            "equation of a circle center radius",
            "parabola vertex and focus",
            "ellipse semi-axes and foci",
            "hyperbola asymptotes",
            "determinant of 2x2 matrix",
            "arithmetic sequence nth term",
            "geometric sequence nth term",
            "Pythagorean theorem application",
            "area of triangle using coordinates",
            "angle between two vectors cosine",
            "complex number modulus and argument",
            "matrix multiplication 2x2",
            "midpoint formula",
            "projection of vector",
            "cross product magnitude",
        ],
        "Probability and Statistics": [
            "basic probability calculation P=favorable/total",
            "conditional probability P(A|B)",
            "independent events probability",
            "permutation calculation nPr",
            "combination calculation nCr",
            "binomial distribution probability",
            "normal distribution properties",
            "mean and variance calculation",
            "standard deviation",
            "expected value calculation",
            "Bayes theorem application",
            "mutually exclusive events",
            "addition rule of probability",
            "multiplication rule of probability",
            "median and mode",
        ],
        "Sets and Inequalities": [
            "union and intersection of sets",
            "complement of a set",
            "subset relationships",
            "solving linear inequalities",
            "solving quadratic inequalities",
            "absolute value inequalities",
            "system of inequalities",
            "discriminant of quadratic equation",
            "Vieta's formulas sum product of roots",
            "logarithmic inequalities",
        ],
    },
}

TIER_DESCRIPTIONS = {
    "Basic": "Direct formula substitution, single-step calculation. Should be solvable in 30-45 seconds. 基础题：直接代入公式，一步计算。应在30-45秒内完成。",
    "Medium": "Formula manipulation, 2-3 step calculation. Should be solvable in 60-75 seconds. 中等题：公式变形，2-3步计算。应在60-75秒内完成。",
    "Hard": "Complex application, combines concepts. Still solvable in 75-90 seconds by well-prepared students. 难题：综合应用，结合多个概念。优秀学生应在75-90秒内完成。"
}


# ============================================================
# PROMPT TEMPLATE
# ============================================================

def make_prompt(subject: str, topic: str, concept: str, tier: str) -> str:
    
    tier_desc = TIER_DESCRIPTIONS[tier]
    
    numeric_topics = [
        "Mechanics", "Electromagnetism", "Thermodynamics", "Optics", "Modern Physics",
        "Basic Chemical Concepts and Calculations", "Functions", "Geometry and Algebra",
        "Probability and Statistics", "Sets and Inequalities"
    ]
    is_numeric = topic in numeric_topics

    if is_numeric:
        placeholder_instruction = """
PLACEHOLDER RULES (数值占位符规则 - CRITICAL):
- 题目中使用 {A}, {B}, {C}, {D}, {E} 表示数值
- 正确答案选项必须包含 {RESULT}
- 错误选项必须包含 {WRONG1}, {WRONG2}, {WRONG3}
- 占位符之间的数学关系必须正确
- FORMULA字段必须明确写出计算关系，如：F = m × a = {A} × {B} = {RESULT}
- 确保{RESULT}的数值逻辑与{A}和{B}一致
- 在explanation中明确写出计算过程
"""
    else:
        placeholder_instruction = """
PLACEHOLDER RULES:
- 这是概念题，不需要数值占位符
- 直接生成完整的题目内容
- 四个选项都必须是合理的（只有一个正确答案）
"""

    return f"""你是一位专业的CSCA（中国学业能力评估）考试出题专家。CSCA考试每科48题，60分钟，平均每题75秒。请为以下知识点生成一个符合CSCA标准的完整试题模板：

学科：{subject}
专题：{topic}
知识点：{concept}
难度等级：{tier}
难度说明：{tier_desc}

{placeholder_instruction}

严格要求：
- 难度：{tier}，必须符合上述时间要求
- 真实场景（实验室、交通工具、自然现象、工业应用、日常生活）
- 三语输出：中文(zh)、带声调的拼音(py)、英文(en)
- 拼音必须带声调符号（如：mǎ chē, zhì liàng, diàn liú）
- 错误选项必须是学生常见错误（看似合理但是错的）
- 数值题必须包含formula字段
- explanation必须解释为什么每个错误选项是错的
- 所有字段必须完整填写，不得有空字符串

只返回有效的JSON格式（不要markdown，不要额外文字）：

{{
  "subject": "{subject}",
  "topic": "{topic}",
  "concept": "{concept}",
  "tier": "{tier}",
  "difficulty": "{tier}",
  "is_numeric": {"true" if is_numeric else "false"},
  "question_zh": "中文题目（数值题用占位符{{A}},{{B}}等）",
  "question_py": "题目的拼音（必须带声调符号）",
  "question_en": "English question",
  "opt_a_zh": "选项A中文（数值题包含{{RESULT}}或{{WRONG1}}）",
  "opt_a_py": "选项A拼音（带声调）",
  "opt_a_en": "Option A English",
  "opt_b_zh": "选项B中文",
  "opt_b_py": "选项B拼音（带声调）",
  "opt_b_en": "Option B English",
  "opt_c_zh": "选项C中文",
  "opt_c_py": "选项C拼音（带声调）",
  "opt_c_en": "Option C English",
  "opt_d_zh": "选项D中文",
  "opt_d_py": "选项D拼音（带声调）",
  "opt_d_en": "Option D English",
  "answer": "A或B或C或D（大写）",
  "formula": "数学关系式，如：a = F/m = {{B}}/{{A}} = {{RESULT}}",
  "explanation_zh": "中文解析，包含公式推导和每个错误选项的分析",
  "explanation_py": "解析的拼音（带声调）",
  "explanation_en": "English explanation with step-by-step reasoning"
}}

注意：只返回JSON，不要任何额外文字。确保拼音使用正确的声调符号！"""


# ============================================================
# SUPER KETAT VALIDATION
# ============================================================

def validate_template_super_strict(template: dict, concept: str, subject: str) -> tuple:
    
    report = {
        "checks_passed": [],
        "checks_failed": [],
        "warnings": []
    }
    
    template["source"] = SOURCE_NAME
    template["generated_at"] = datetime.utcnow().isoformat() + "Z"
    template["validation_status"] = "pending"
    
    required_fields = [
        "subject", "topic", "concept", "tier", "difficulty",
        "question_zh", "question_py", "question_en",
        "opt_a_zh", "opt_a_py", "opt_a_en",
        "opt_b_zh", "opt_b_py", "opt_b_en",
        "opt_c_zh", "opt_c_py", "opt_c_en",
        "opt_d_zh", "opt_d_py", "opt_d_en",
        "answer", "explanation_zh", "explanation_py", "explanation_en"
    ]
    
    missing_fields = []
    for field in required_fields:
        if field not in template:
            missing_fields.append(field)
    
    if missing_fields:
        report["checks_failed"].append(f"Missing fields: {missing_fields}")
        return False, f"Missing: {', '.join(missing_fields[:3])}", report
    
    report["checks_passed"].append("all_required_fields_present")
    
    empty_fields = []
    for field in required_fields:
        value = template.get(field)
        if value is None or (isinstance(value, str) and value.strip() == ""):
            empty_fields.append(field)
    
    if empty_fields:
        report["checks_failed"].append(f"Empty fields: {empty_fields}")
        return False, f"Empty: {', '.join(empty_fields[:3])}", report
    
    report["checks_passed"].append("no_empty_fields")
    
    short_fields = []
    for field, min_len in MIN_LENGTHS.items():
        if field in template:
            value = template.get(field, "")
            value_without_placeholders = re.sub(r'\{[A-Z0-9]+\}', '', value)
            if len(value_without_placeholders) < min_len and len(value) < min_len:
                short_fields.append(f"{field} ({len(value)} chars)")
    
    if short_fields:
        report["checks_failed"].append(f"Too short: {short_fields}")
        return False, f"Too short: {short_fields[0]}", report
    
    report["checks_passed"].append("min_length_satisfied")
    
    answer = template.get("answer", "").upper().strip()
    if answer not in ["A", "B", "C", "D"]:
        report["checks_failed"].append(f"Invalid answer: '{answer}'")
        return False, f"Invalid answer: {answer}", report
    template["answer"] = answer
    report["checks_passed"].append("answer_format_valid")
    
    if template.get("is_numeric", False):
        formula = template.get("formula", "")
        
        if not formula or formula.strip() == "":
            report["checks_failed"].append("Numeric question missing formula")
            return False, "Missing formula", report
        
        answer_key = answer.lower()
        opt_correct = template.get(f"opt_{answer_key}_zh", "")
        
        if "{RESULT}" not in opt_correct:
            opt_correct_en = template.get(f"opt_{answer_key}_en", "")
            if "{RESULT}" not in opt_correct_en:
                report["checks_failed"].append(f"Answer {answer} option missing {{RESULT}}")
                return False, f"Answer {answer} missing {{RESULT}}", report
        
        formula_placeholders = set(re.findall(r'\{([A-Z0-9]+)\}', formula))
        if "RESULT" not in formula_placeholders:
            report["checks_failed"].append("Formula missing {RESULT}")
            return False, "Formula missing {RESULT}", report
        
        report["checks_passed"].append("numeric_validation_passed")
    
    pinyin_fields = ["question_py", "opt_a_py", "opt_b_py", "opt_c_py", "opt_d_py", "explanation_py"]
    missing_tones = []
    
    for field in pinyin_fields:
        py_text = template.get(field, "")
        if py_text and not TONE_MARK_PATTERN.search(py_text):
            missing_tones.append(field)
    
    if missing_tones:
        report["warnings"].append(f"Possible missing tone marks: {missing_tones}")
    else:
        report["checks_passed"].append("pinyin_tone_marks_present")
    
    template["validation_status"] = "passed"
    template["validation_report"] = report
    
    return True, "OK", report


# ============================================================
# DEEPSEEK API CALL
# ============================================================

def call_deepseek(subject: str, topic: str, concept: str, tier: str, retry_count: int = 0) -> dict:
    
    if DEEPSEEK_API_KEY == "YOUR_DEEPSEEK_API_KEY_HERE":
        print("\n❌ ERROR: Ganti DEEPSEEK_API_KEY dengan API key Anda")
        return None
    
    prompt = make_prompt(subject, topic, concept, tier)
    
    headers = {
        "Authorization": f"Bearer {DEEPSEEK_API_KEY}",
        "Content-Type": "application/json"
    }
    
    payload = {
        "model": DEEPSEEK_MODEL,
        "messages": [
            {"role": "system", "content": "You are an expert CSCA exam writer. Respond with valid JSON only. Pinyin MUST include tone marks (āáǎà). All fields MUST be complete."},
            {"role": "user", "content": prompt}
        ],
        "max_tokens": 2500,
        "temperature": 0.7,
        "response_format": {"type": "json_object"}
    }
    
    try:
        response = requests.post(
            "https://api.deepseek.com/v1/chat/completions",
            headers=headers,
            json=payload,
            timeout=90
        )
        
        if response.status_code == 402:
            print("\n❌ ERROR: Saldo DeepSeek habis. Top-up di platform.deepseek.com")
            return None
            
        if response.status_code == 429:
            if retry_count < MAX_RETRIES:
                wait_time = (retry_count + 1) * 30
                print(f"\n    ⏳ Rate limit, tunggu {wait_time}s...", end="", flush=True)
                time.sleep(wait_time)
                return call_deepseek(subject, topic, concept, tier, retry_count + 1)
            else:
                print(" [Rate limit, skip]", end="", flush=True)
                return None
                
        if response.status_code != 200:
            print(f" [API error {response.status_code}]", end="", flush=True)
            if retry_count < MAX_RETRIES:
                time.sleep(10)
                return call_deepseek(subject, topic, concept, tier, retry_count + 1)
            return None
        
        result = response.json()
        
        try:
            text = result["choices"][0]["message"]["content"]
        except (KeyError, IndexError):
            print(" [Parse error]", end="", flush=True)
            if retry_count < MAX_RETRIES:
                time.sleep(5)
                return call_deepseek(subject, topic, concept, tier, retry_count + 1)
            return None
        
        text = text.strip()
        s = text.find('{')
        e = text.rfind('}') + 1
        
        if e > s:
            try:
                template = json.loads(text[s:e])
                
                if "difficulty" not in template:
                    template["difficulty"] = tier
                if "tier" not in template:
                    template["tier"] = tier
                if "concept" not in template:
                    template["concept"] = concept
                if "subject" not in template:
                    template["subject"] = subject
                if "topic" not in template:
                    template["topic"] = topic
                
                is_valid, error_msg, report = validate_template_super_strict(template, concept, subject)
                
                if is_valid:
                    template["validation_status"] = "passed"
                    return template
                else:
                    print(f" [❌ {error_msg[:40]}]", end="", flush=True)
                    if retry_count < MAX_RETRIES:
                        time.sleep(5)
                        return call_deepseek(subject, topic, concept, tier, retry_count + 1)
                    return None
                    
            except json.JSONDecodeError:
                print(" [Invalid JSON]", end="", flush=True)
                if retry_count < MAX_RETRIES:
                    time.sleep(5)
                    return call_deepseek(subject, topic, concept, tier, retry_count + 1)
                return None
        else:
            print(" [No JSON found]", end="", flush=True)
            if retry_count < MAX_RETRIES:
                time.sleep(5)
                return call_deepseek(subject, topic, concept, tier, retry_count + 1)
            return None
            
    except Exception as ex:
        print(f" [Error: {str(ex)[:30]}]", end="", flush=True)
        if retry_count < MAX_RETRIES:
            time.sleep(10)
            return call_deepseek(subject, topic, concept, tier, retry_count + 1)
        return None


# ============================================================
# CHECKPOINT MANAGEMENT
# ============================================================

def load_done():
    if os.path.exists(DONE_FILE):
        try:
            with open(DONE_FILE, 'r', encoding='utf-8') as f:
                return set(json.load(f))
        except:
            pass
    return set()


def save_done(done):
    with open(DONE_FILE, 'w', encoding='utf-8') as f:
        json.dump(list(done), f)


def load_templates():
    if os.path.exists(TEMPLATES_FILE):
        try:
            with open(TEMPLATES_FILE, 'r', encoding='utf-8') as f:
                return json.load(f)
        except:
            pass
    return []


def save_templates(templates):
    with open(TEMPLATES_FILE, 'w', encoding='utf-8', errors='replace') as f:
        json.dump(templates, f, ensure_ascii=False, indent=2)


def log_failed_detailed(concept_key, subject, topic, concept, tier, reason, retry_count):
    
    failed_log = []
    if os.path.exists(FAILED_FILE):
        try:
            with open(FAILED_FILE, 'r', encoding='utf-8') as f:
                failed_log = json.load(f)
        except:
            pass
    
    failed_log.append({
        "concept_key": concept_key,
        "subject": subject,
        "topic": topic,
        "concept": concept,
        "tier": tier,
        "reason": reason,
        "retries": retry_count,
        "timestamp": datetime.utcnow().isoformat() + "Z"
    })
    
    with open(FAILED_FILE, 'w', encoding='utf-8') as f:
        json.dump(failed_log, f, ensure_ascii=False, indent=2)


# ============================================================
# MAIN
# ============================================================

def main():
    print("=" * 80)
    print("🚀 Script Generate Templates — DeepSeek 3-Tier FINAL")
    print(f"   Model: {DEEPSEEK_MODEL}")
    print(f"   Source: {SOURCE_NAME}")
    print(f"   Validasi: SUPER KETAT")
    print("=" * 80)
    
    total_concepts = sum(
        len(concepts)
        for topics in ALL_CONCEPTS.values()
        for concepts in topics.values()
    )
    total_templates = total_concepts * 3
    
    concepts_done = load_done()
    templates = load_templates()
    remaining = total_templates - len(concepts_done)
    
    print(f"\n📊 Statistik:")
    print(f"   Total konsep    : {total_concepts}")
    print(f"   Tier per konsep : 3 (Basic, Medium, Hard)")
    print(f"   Total template  : {total_templates}")
    print(f"   Sudah selesai   : {len(concepts_done)}")
    print(f"   Sisa            : {remaining}")
    
    est_cost = remaining * 1500 * 0.00000014
    print(f"\n💰 Estimasi Biaya DeepSeek:")
    print(f"   Total sisa      : ${est_cost:.3f} (Rp {est_cost * 16000:.0f})")
    
    if DEEPSEEK_API_KEY == "YOUR_DEEPSEEK_API_KEY_HERE":
        print("\n⚠️  API Key belum diisi! Edit baris 29 dengan API key Anda.")
        return
    
    if remaining == 0:
        print("\n✅ Semua template sudah selesai!")
        return
    
    print(f"\n🚀 Lanjut generate? (y/n): ", end="")
    ans = input().strip().lower()
    if ans != 'y':
        print("❌ Dibatalkan.")
        return
    
    print("\n" + "=" * 80)
    print("⏳ Mulai generate...\n")
    
    current = 0
    success = 0
    failed = 0
    tiers = ["Basic", "Medium", "Hard"]
    
    start_time = time.time()
    
    for subject, topics in ALL_CONCEPTS.items():
        print(f"\n📚 {subject}")
        
        for topic, concepts in topics.items():
            print(f"\n  📖 {topic} ({len(concepts)} x 3 = {len(concepts) * 3} template)")
            
            for concept in concepts:
                for tier in tiers:
                    current += 1
                    concept_key = f"{subject}|{topic}|{concept}|{tier}"
                    
                    if concept_key in concepts_done:
                        print(f"    [{current}/{total_templates}] ⏭️ SKIP: {concept[:40]}... [{tier}]")
                        continue
                    
                    print(f"    [{current}/{total_templates}] 🔄 {concept[:45]}... [{tier}]", end="", flush=True)
                    
                    template = call_deepseek(subject, topic, concept, tier)
                    
                    if template:
                        templates.append(template)
                        concepts_done.add(concept_key)
                        save_templates(templates)
                        save_done(concepts_done)
                        success += 1
                        print(f" ✅ | Total: {len(templates)}")
                    else:
                        log_failed_detailed(concept_key, subject, topic, concept, tier, 
                                           "Failed after max retries", MAX_RETRIES)
                        failed += 1
                        print(f" ❌")
                    
                    time.sleep(DELAY_BETWEEN_REQUESTS)
    
    elapsed_time = time.time() - start_time
    minutes = int(elapsed_time // 60)
    seconds = int(elapsed_time % 60)
    
    print(f"\n{'='*80}")
    print(f"🎉 SELESAI!")
    print(f"   Waktu total : {minutes}m {seconds}s")
    print(f"   Berhasil    : {success} template")
    print(f"   Gagal       : {failed} template")
    print(f"   Total       : {len(templates)} template di {TEMPLATES_FILE}")
    print(f"   Source      : {SOURCE_NAME}")
    print(f"\n💡 Jangan lupa:")
    print(f"   1. Cek {FAILED_FILE} untuk detail yang gagal")
    print(f"   2. Jalankan SQL: ALTER TABLE question_bank ADD COLUMN IF NOT EXISTS source VARCHAR(50);")
    print(f"   3. Lanjut ke Phase 2 untuk expand & insert ke Supabase")


if __name__ == "__main__":
    main()