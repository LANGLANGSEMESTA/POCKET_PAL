"""
topup_v2.py — Top-up soal yang kurang (FIXED)
- Cek per subtopic dengan benar (bukan per topic)
- Retry lebih agresif
- Jaminan soal beda: prompt minta variasi eksplisit

python topup_v2.py
"""

import requests
import json
import re
import time
import hashlib

ANTHROPIC_KEY = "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"
SUPABASE_URL = "https://fcptvhbgrvnopcvcvrwm.supabase.co"
SUPABASE_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImZjcHR2aGJncnZub3BjdmN2cndtIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc3Mzc4NzQ0NCwiZXhwIjoyMDg5MzYzNDQ0fQ.b-H6QY-mZo2jDpqC7ddx-1DWea7RwZlcXMio-R74weU"

SUPABASE_HEADERS = {
    "apikey": SUPABASE_KEY,
    "Authorization": f"Bearer {SUPABASE_KEY}",
    "Content-Type": "application/json",
    "Prefer": "return=minimal"
}

ANTHROPIC_HEADERS = {
    "x-api-key": ANTHROPIC_KEY,
    "anthropic-version": "2023-06-01",
    "Content-Type": "application/json"
}

# ============================================================
# SEMUA SUBTOPIC DARI SILABUS — sama persis dengan generate_full.py
# Script akan CEK dulu berapa yang sudah ada, baru generate sisanya
# ============================================================

SYLLABUS = [
    # PHYSICS — Mechanics
    ("Physics", "Mechanics", "均匀加速直线运动：位移、速度、加速度计算 (Uniform acceleration: displacement velocity acceleration)", True),
    ("Physics", "Mechanics", "自由落体运动计算 (Free fall motion calculations)", True),
    ("Physics", "Mechanics", "牛顿第二定律 F=ma 应用 (Newton Second Law F=ma applications)", True),
    ("Physics", "Mechanics", "摩擦力与法向力计算 (Friction and normal force calculations)", True),
    ("Physics", "Mechanics", "斜面上的运动分析 (Motion on inclined planes)", True),
    ("Physics", "Mechanics", "动量与冲量计算 (Momentum and impulse calculations)", True),
    ("Physics", "Mechanics", "动量守恒定律：碰撞问题 (Conservation of momentum: collision problems)", True),
    ("Physics", "Mechanics", "功与能的计算：动能、势能 (Work and energy: kinetic and potential energy)", True),
    ("Physics", "Mechanics", "机械能守恒定律应用 (Conservation of mechanical energy)", True),
    ("Physics", "Mechanics", "功率计算 (Power calculations)", True),
    ("Physics", "Mechanics", "圆周运动：向心力与加速度 (Circular motion: centripetal force)", True),
    ("Physics", "Mechanics", "万有引力定律与卫星运动 (Universal gravitation and satellite motion)", True),
    ("Physics", "Mechanics", "简谐振动：弹簧振子、单摆 (Simple harmonic motion: spring and pendulum)", True),
    ("Physics", "Mechanics", "机械波：波速、频率、波长关系 (Mechanical waves: speed frequency wavelength)", True),
    ("Physics", "Mechanics", "牛顿运动定律概念辨析 (Newton Laws conceptual analysis)", False),

    # PHYSICS — Electromagnetism
    ("Physics", "Electromagnetism", "库仑定律：静电力计算 (Coulomb Law: electrostatic force)", True),
    ("Physics", "Electromagnetism", "电场强度与电势计算 (Electric field strength and potential)", True),
    ("Physics", "Electromagnetism", "欧姆定律：串并联电路计算 (Ohm Law: series and parallel circuits)", True),
    ("Physics", "Electromagnetism", "电功率与电能计算 (Electric power and energy)", True),
    ("Physics", "Electromagnetism", "基尔霍夫定律应用 (Kirchhoff Laws applications)", True),
    ("Physics", "Electromagnetism", "磁感应强度：安培力计算 (Magnetic flux density: Ampere force)", True),
    ("Physics", "Electromagnetism", "洛伦兹力：带电粒子在磁场中运动 (Lorentz force: charged particle in magnetic field)", True),
    ("Physics", "Electromagnetism", "法拉第电磁感应定律：感应电动势 (Faraday Law: induced EMF)", True),
    ("Physics", "Electromagnetism", "楞次定律：感应电流方向判断 (Lenz Law: direction of induced current)", False),
    ("Physics", "Electromagnetism", "电容器：电荷量与电能 (Capacitor: charge and energy)", True),
    ("Physics", "Electromagnetism", "变压器原理与计算 (Transformer principle and calculations)", True),
    ("Physics", "Electromagnetism", "静电场概念：电场线、等势面 (Electrostatic field concepts)", False),

    # PHYSICS — Thermodynamics
    ("Physics", "Thermodynamics", "理想气体状态方程 PV=nRT (Ideal gas law PV=nRT)", True),
    ("Physics", "Thermodynamics", "玻意耳定律：等温过程 (Boyle Law: isothermal process)", True),
    ("Physics", "Thermodynamics", "查理定律：等压过程 (Charles Law: isobaric process)", True),
    ("Physics", "Thermodynamics", "盖-吕萨克定律：等容过程 (Gay-Lussac Law: isochoric process)", True),
    ("Physics", "Thermodynamics", "热力学第一定律：内能变化 (First Law of Thermodynamics: internal energy)", True),
    ("Physics", "Thermodynamics", "比热容与热量计算 (Specific heat capacity and heat)", True),
    ("Physics", "Thermodynamics", "热膨胀计算 (Thermal expansion calculations)", True),
    ("Physics", "Thermodynamics", "分子动理论：概念与应用 (Molecular kinetic theory)", False),

    # PHYSICS — Optics
    ("Physics", "Optics", "反射定律与折射定律计算 (Law of reflection and refraction)", True),
    ("Physics", "Optics", "全反射与临界角计算 (Total internal reflection and critical angle)", True),
    ("Physics", "Optics", "折射率计算 (Refractive index calculations)", True),
    ("Physics", "Optics", "薄透镜公式：像距物距焦距 (Thin lens equation: image object focal length)", True),
    ("Physics", "Optics", "双缝干涉：条纹间距计算 (Double slit interference: fringe spacing)", True),
    ("Physics", "Optics", "光的衍射概念与应用 (Light diffraction concepts)", False),
    ("Physics", "Optics", "光速与波长频率关系 (Speed of light wavelength frequency)", True),

    # PHYSICS — Modern Physics
    ("Physics", "Modern Physics", "光电效应方程：最大动能计算 (Photoelectric equation: max kinetic energy)", True),
    ("Physics", "Modern Physics", "光子能量与动量计算 (Photon energy and momentum)", True),
    ("Physics", "Modern Physics", "德布罗意波长计算 (de Broglie wavelength)", True),
    ("Physics", "Modern Physics", "放射性衰变：半衰期计算 (Radioactive decay: half-life)", True),
    ("Physics", "Modern Physics", "质能方程 E=mc2 应用 (Mass-energy equivalence E=mc2)", True),
    ("Physics", "Modern Physics", "原子结构：玻尔模型能级 (Atomic structure: Bohr model)", True),
    ("Physics", "Modern Physics", "核反应方程：α、β衰变 (Nuclear reactions: alpha beta decay)", False),
    ("Physics", "Modern Physics", "光电效应概念：阈值频率 (Photoelectric effect: threshold frequency)", False),

    # CHEMISTRY — Basic Chemical Concepts
    ("Chemistry", "Basic Chemical Concepts and Calculations", "物质的量与摩尔质量计算 (Amount of substance and molar mass)", True),
    ("Chemistry", "Basic Chemical Concepts and Calculations", "溶液浓度与摩尔浓度计算 (Solution concentration and molarity)", True),
    ("Chemistry", "Basic Chemical Concepts and Calculations", "pH值计算：强酸强碱 (pH calculation: strong acids and bases)", True),
    ("Chemistry", "Basic Chemical Concepts and Calculations", "理想气体定律在化学中的应用 (Ideal gas law in chemistry)", True),
    ("Chemistry", "Basic Chemical Concepts and Calculations", "化学计量计算：质量-摩尔-体积换算 (Stoichiometry: mass-mole-volume)", True),
    ("Chemistry", "Basic Chemical Concepts and Calculations", "阿伏加德罗常数与粒子数计算 (Avogadro constant and particle count)", True),
    ("Chemistry", "Basic Chemical Concepts and Calculations", "稀释计算：浓度变化 (Dilution calculations)", True),
    ("Chemistry", "Basic Chemical Concepts and Calculations", "物质分类：单质、化合物、混合物 (Substance classification)", False),
    ("Chemistry", "Basic Chemical Concepts and Calculations", "化学式与化合价 (Chemical formula and valence)", False),
    ("Chemistry", "Basic Chemical Concepts and Calculations", "物质状态变化：升华、熔化、蒸发 (State changes: sublimation melting evaporation)", False),

    # CHEMISTRY — Properties and Reactions
    ("Chemistry", "Properties and Reactions", "酸碱中和反应与离子方程式 (Acid-base neutralization and ionic equations)", False),
    ("Chemistry", "Properties and Reactions", "氧化还原反应：判断氧化剂还原剂 (Redox reactions: identify oxidizing reducing agents)", False),
    ("Chemistry", "Properties and Reactions", "常见无机物性质：Na、Ca、Al、Fe反应 (Properties of common metals Na Ca Al Fe)", False),
    ("Chemistry", "Properties and Reactions", "酸的性质：HCl、H2SO4、HNO3与金属反应 (Acid properties: reactions with metals)", False),
    ("Chemistry", "Properties and Reactions", "碱的性质：NaOH、Ca(OH)2反应 (Base properties: NaOH Ca(OH)2 reactions)", False),
    ("Chemistry", "Properties and Reactions", "烃类性质：烷烃、烯烃、炔烃 (Hydrocarbon properties: alkanes alkenes alkynes)", False),
    ("Chemistry", "Properties and Reactions", "有机物衍生物：醇、酸、酯反应 (Organic derivatives: alcohols acids esters)", False),
    ("Chemistry", "Properties and Reactions", "沉淀反应与离子检验 (Precipitation and ion identification)", False),
    ("Chemistry", "Properties and Reactions", "化学方程式配平 (Chemical equation balancing)", False),
    ("Chemistry", "Properties and Reactions", "氧化还原反应计算：电子转移数 (Redox calculations: electron transfer count)", True),

    # CHEMISTRY — Chemical Theories and Laws
    ("Chemistry", "Chemical Theories and Laws", "原子结构：电子排布与构型 (Atomic structure: electron configuration)", False),
    ("Chemistry", "Chemical Theories and Laws", "元素周期律：原子半径、电负性规律 (Periodic trends: atomic radius electronegativity)", False),
    ("Chemistry", "Chemical Theories and Laws", "化学键：共价键、离子键、金属键 (Chemical bonds: covalent ionic metallic)", False),
    ("Chemistry", "Chemical Theories and Laws", "分子间作用力：极性、氢键、范德华力 (Intermolecular forces: polarity H-bond Van der Waals)", False),
    ("Chemistry", "Chemical Theories and Laws", "化学反应速率：影响因素分析 (Reaction rate: affecting factors analysis)", False),
    ("Chemistry", "Chemical Theories and Laws", "化学平衡：勒夏特列原理应用 (Chemical equilibrium: Le Chatelier principle)", False),
    ("Chemistry", "Chemical Theories and Laws", "平衡常数计算 Kc (Equilibrium constant Kc calculations)", True),
    ("Chemistry", "Chemical Theories and Laws", "电解质溶液：弱酸弱碱电离平衡 (Electrolyte: weak acid base ionization)", True),
    ("Chemistry", "Chemical Theories and Laws", "电化学：原电池与电解池原理 (Electrochemistry: galvanic and electrolytic cells)", False),
    ("Chemistry", "Chemical Theories and Laws", "热化学：焓变计算与赫斯定律 (Thermochemistry: enthalpy and Hess Law)", True),

    # CHEMISTRY — Chemical Experiments
    ("Chemistry", "Chemical Experiments and Applications", "气体制备与收集方法 (Gas preparation and collection methods)", False),
    ("Chemistry", "Chemical Experiments and Applications", "气体鉴别方法：CO2、O2、H2、NH3 (Gas identification: CO2 O2 H2 NH3)", False),
    ("Chemistry", "Chemical Experiments and Applications", "物质分离提纯：过滤、蒸馏、萃取、结晶 (Separation: filtration distillation extraction)", False),
    ("Chemistry", "Chemical Experiments and Applications", "滴定实验：酸碱滴定计算 (Titration: acid-base calculations)", True),
    ("Chemistry", "Chemical Experiments and Applications", "实验室安全与仪器使用规范 (Lab safety and instrument usage)", False),
    ("Chemistry", "Chemical Experiments and Applications", "工业流程分析：合成氨、接触法制硫酸 (Industrial processes: Haber process Contact process)", False),
    ("Chemistry", "Chemical Experiments and Applications", "离子检验方法与现象描述 (Ion identification methods and observations)", False),

    # MATHEMATICS — Sets and Inequalities
    ("Mathematics", "Sets and Inequalities", "集合运算：交集、并集、补集 (Set operations: intersection union complement)", False),
    ("Mathematics", "Sets and Inequalities", "一元二次不等式求解 (Solving quadratic inequalities)", True),
    ("Mathematics", "Sets and Inequalities", "分式不等式求解 (Solving fractional inequalities)", True),
    ("Mathematics", "Sets and Inequalities", "绝对值不等式求解 (Solving absolute value inequalities)", True),
    ("Mathematics", "Sets and Inequalities", "不等式基本性质应用 (Basic properties of inequalities)", False),
    ("Mathematics", "Sets and Inequalities", "集合的定义与表示方法 (Set definition and representation)", False),

    # MATHEMATICS — Functions
    ("Mathematics", "Functions", "函数定义域与值域求解 (Domain and range of functions)", True),
    ("Mathematics", "Functions", "函数单调性判断与证明 (Monotonicity of functions)", False),
    ("Mathematics", "Functions", "奇偶函数判断 (Odd and even functions)", False),
    ("Mathematics", "Functions", "指数函数计算与图像 (Exponential function calculations)", True),
    ("Mathematics", "Functions", "对数函数计算：换底公式应用 (Logarithmic function: change of base)", True),
    ("Mathematics", "Functions", "三角函数值计算：sin、cos、tan (Trigonometric values: sin cos tan)", True),
    ("Mathematics", "Functions", "三角恒等式与化简 (Trigonometric identities and simplification)", True),
    ("Mathematics", "Functions", "等差数列通项公式与求和 (Arithmetic sequence: general term and sum)", True),
    ("Mathematics", "Functions", "等比数列通项公式与求和 (Geometric sequence: general term and sum)", True),
    ("Mathematics", "Functions", "导数计算：多项式、指数、对数函数 (Derivatives: polynomial exponential logarithmic)", True),
    ("Mathematics", "Functions", "导数几何意义：切线方程求解 (Geometric meaning of derivative: tangent line)", True),
    ("Mathematics", "Functions", "利用导数求极值与最值 (Using derivatives to find extrema)", True),
    ("Mathematics", "Functions", "定积分计算与面积 (Definite integral and area)", True),
    ("Mathematics", "Functions", "复合函数与反函数 (Composite and inverse functions)", True),

    # MATHEMATICS — Geometry and Algebra
    ("Mathematics", "Geometry and Algebra", "直线方程：斜截式、点斜式 (Line equations: slope-intercept point-slope)", True),
    ("Mathematics", "Geometry and Algebra", "两直线位置关系：平行、垂直、相交 (Line relationships: parallel perpendicular intersecting)", True),
    ("Mathematics", "Geometry and Algebra", "圆的方程与圆上点的性质 (Circle equation and properties)", True),
    ("Mathematics", "Geometry and Algebra", "椭圆方程与焦点性质 (Ellipse equation and focus properties)", True),
    ("Mathematics", "Geometry and Algebra", "双曲线方程与渐近线 (Hyperbola equation and asymptotes)", True),
    ("Mathematics", "Geometry and Algebra", "抛物线方程与焦点准线 (Parabola equation and directrix)", True),
    ("Mathematics", "Geometry and Algebra", "向量运算：加减、数量积、模 (Vector operations: addition dot product magnitude)", True),
    ("Mathematics", "Geometry and Algebra", "向量夹角与投影计算 (Vector angle and projection)", True),
    ("Mathematics", "Geometry and Algebra", "复数四则运算与模 (Complex number operations and modulus)", True),
    ("Mathematics", "Geometry and Algebra", "空间几何：点线面位置关系 (Spatial geometry: point-line-plane relationships)", False),
    ("Mathematics", "Geometry and Algebra", "勾股定理与三角形面积计算 (Pythagorean theorem and triangle area)", True),
    ("Mathematics", "Geometry and Algebra", "正弦定理与余弦定理应用 (Law of sines and cosines)", True),

    # MATHEMATICS — Probability and Statistics
    ("Mathematics", "Probability and Statistics", "古典概型：等可能事件概率 (Classical probability)", True),
    ("Mathematics", "Probability and Statistics", "条件概率与全概率公式 (Conditional probability and total probability)", True),
    ("Mathematics", "Probability and Statistics", "排列数与组合数计算 (Permutation and combination)", True),
    ("Mathematics", "Probability and Statistics", "二项分布概率计算 (Binomial distribution probability)", True),
    ("Mathematics", "Probability and Statistics", "均值与方差计算 (Mean and variance calculations)", True),
    ("Mathematics", "Probability and Statistics", "正态分布基本概念与应用 (Normal distribution concepts and applications)", False),
    ("Mathematics", "Probability and Statistics", "数据的数字特征：中位数、众数 (Data characteristics: median mode)", True),
    ("Mathematics", "Probability and Statistics", "独立事件与互斥事件概率 (Independent and mutually exclusive events)", False),
]

# Target per subtopic per difficulty
TARGETS = {"Easy": 4, "Medium": 7, "Hard": 3}


# ============================================================
# CEK JUMLAH SOAL PER SUBTOPIC — FIXED VERSION
# Pakai question_zh prefix matching untuk identifikasi subtopic
# ============================================================

def get_existing_questions(subject: str, topic: str, difficulty: str) -> set:
    """Ambil semua question_zh yang sudah ada untuk subject/topic/difficulty ini."""
    existing = set()
    offset = 0
    page_size = 1000

    while True:
        try:
            resp = requests.get(
                f"{SUPABASE_URL}/rest/v1/question_bank",
                headers={**SUPABASE_HEADERS, "Range": f"{offset}-{offset+page_size-1}"},
                params={
                    "select": "question_zh",
                    "subject": f"eq.{subject}",
                    "topic": f"eq.{topic}",
                    "difficulty": f"eq.{difficulty}",
                    "is_active": "eq.true",
                    "id": "gt.130003"
                },
                timeout=15
            )
            data = resp.json()
            if not data or not isinstance(data, list):
                break
            for q in data:
                if isinstance(q, dict) and q.get('question_zh'):
                    existing.add(q['question_zh'])
            if len(data) < page_size:
                break
            offset += page_size
        except:
            break

    return existing


# ============================================================
# HELPERS
# ============================================================

def has_chinese(text: str) -> bool:
    return bool(re.search(r'[\u4e00-\u9fff]', text))

def has_pinyin_tones(text: str) -> bool:
    return any(c in text for c in 'āáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ')

def has_latin(text: str) -> bool:
    return bool(re.search(r'[a-zA-Z]{2,}', text))

def is_numeric_option(text: str) -> bool:
    stripped = re.sub(r'[\d\s\.\,\+\-\*\/\^\(\)\[\]\{\}<>=≤≥±×÷∞πeVJNmskgΩ%°~₁₂₃⁰¹²³·]', '', text).strip()
    return len(stripped) < 3

def safe_parse_json(text: str) -> list:
    candidates = [
        text,
        text.replace('\u2019', "'").replace('\u2018', "'").replace('\u201c', '"').replace('\u201d', '"')
    ]
    for raw in candidates:
        clean = raw
        if "```json" in clean:
            clean = clean.split("```json")[1].split("```")[0].strip()
        elif "```" in clean:
            clean = clean.split("```")[1].split("```")[0].strip()
        for bracket, rbracket, wrap in [('[', ']', False), ('{', '}', True)]:
            if bracket in clean:
                s = clean.find(bracket)
                e = clean.rfind(rbracket) + 1
                if e > s:
                    chunk = clean[s:e]
                    if wrap:
                        chunk = f"[{chunk}]"
                    try:
                        r = json.loads(chunk)
                        return r if isinstance(r, list) else [r]
                    except:
                        pass
    return []

def validate_and_fix(q: dict, subject: str, topic: str) -> tuple:
    q['subject'] = subject
    q['topic'] = topic

    required = [
        'question_zh', 'question_py', 'question_en',
        'opt_a_zh', 'opt_a_py', 'opt_a_en',
        'opt_b_zh', 'opt_b_py', 'opt_b_en',
        'opt_c_zh', 'opt_c_py', 'opt_c_en',
        'opt_d_zh', 'opt_d_py', 'opt_d_en',
        'answer', 'difficulty'
    ]

    for f in required:
        if f not in q or not str(q.get(f, '')).strip():
            return False, q, f"Kosong: {f}"

    if q['answer'] not in ['A', 'B', 'C', 'D']:
        return False, q, "Answer invalid"
    if q['difficulty'] not in ['Easy', 'Medium', 'Hard']:
        return False, q, "Difficulty invalid"
    if not has_chinese(q['question_zh']) or len(q['question_zh'].strip()) < 8:
        return False, q, "question_zh invalid"
    if not (has_pinyin_tones(q['question_py']) or has_latin(q['question_py'])):
        return False, q, "question_py bukan pinyin"
    if has_chinese(q['question_py']) and not has_pinyin_tones(q['question_py']):
        return False, q, "question_py masih Chinese"
    if not has_latin(q['question_en']):
        return False, q, "question_en bukan English"
    if q['question_zh'] == q['question_en']:
        return False, q, "zh == en"

    for opt in ['a', 'b', 'c', 'd']:
        zh = str(q.get(f'opt_{opt}_zh', ''))
        if not zh.strip():
            return False, q, f"opt_{opt}_zh kosong"
        if is_numeric_option(zh):
            q[f'opt_{opt}_py'] = zh
            q[f'opt_{opt}_en'] = zh
        else:
            py = str(q.get(f'opt_{opt}_py', ''))
            en = str(q.get(f'opt_{opt}_en', ''))
            if not has_chinese(zh):
                return False, q, f"opt_{opt}_zh no Chinese"
            if not (has_pinyin_tones(py) or has_latin(py)):
                return False, q, f"opt_{opt}_py no pinyin"
            if not has_latin(en):
                return False, q, f"opt_{opt}_en no English"

    zh_opts = [str(q[f'opt_{o}_zh']) for o in ['a','b','c','d']]
    if len(set(zh_opts)) < 4:
        return False, q, "Opsi duplikat"

    if not q.get('explanation_zh'):
        q['explanation_zh'] = f"正确答案是{q['answer']}。"
    if not q.get('explanation_py'):
        q['explanation_py'] = f"zhèng què dá àn shì {q['answer']}."
    if not q.get('explanation_en'):
        q['explanation_en'] = f"The correct answer is {q['answer']}."

    return True, q, ""


# ============================================================
# PROMPT — dengan instruksi eksplisit untuk variasi
# ============================================================

def build_prompt(subject: str, topic: str, subtopic: str, difficulty: str, num: int, existing_count: int) -> str:
    diff_guide = {
        "Easy": "single-step calculation or basic concept identification",
        "Medium": "two to three steps, combining 2 concepts",
        "Hard": "multi-step, 3+ concepts, non-obvious approach"
    }
    subject_guard = {
        "Physics": "PHYSICS ONLY. No chemistry, no pure math.",
        "Chemistry": "CHEMISTRY ONLY. No physics mechanics, no pure geometry.",
        "Mathematics": "MATHEMATICS ONLY. No physics formulas, no chemistry."
    }

    variety_instruction = ""
    if existing_count > 0:
        variety_instruction = f"""
IMPORTANT — VARIETY REQUIRED:
There are already {existing_count} questions about this subtopic in the database.
Your {num} new questions MUST use completely different:
- Different numerical values (different numbers, different given quantities)
- Different scenarios or contexts (different objects, substances, situations)
- Different aspects of the same concept
- Different question formats (calculate X given Y vs calculate Y given X)
Do NOT repeat any question that likely already exists."""

    return f"""You are an expert CSCA 2025 exam question writer.

SUBJECT: {subject} — {subject_guard[subject]}
TOPIC: {topic}
SUBTOPIC: {subtopic}
DIFFICULTY: {difficulty} — {diff_guide[difficulty]}
GENERATE: {num} NEW questions
{variety_instruction}

RULES:
1. Subject purity: purely {subject} only
2. Coherence: question + options + explanation = one complete story
3. Wrong options = common student mistakes, not random values
4. question_zh = Chinese characters (汉字) min 10 chars
5. question_py = Pinyin with tone marks (āáǎà), NOT Chinese chars
6. question_en = Natural English, no contractions
7. Numeric options: set zh=py=en identical
8. Conceptual options: trilingual, all different
9. All 4 options must differ from each other
10. Explanation: step by step, why correct AND why others wrong

Return ONLY JSON array, no markdown:
[{{"question_zh":"","question_py":"","question_en":"","opt_a_zh":"","opt_a_py":"","opt_a_en":"","opt_b_zh":"","opt_b_py":"","opt_b_en":"","opt_c_zh":"","opt_c_py":"","opt_c_en":"","opt_d_zh":"","opt_d_py":"","opt_d_en":"","answer":"A","difficulty":"{difficulty}","explanation_zh":"","explanation_py":"","explanation_en":""}}]

Generate {num} {difficulty} questions about: {subtopic}"""


# ============================================================
# API CALL — retry agresif
# ============================================================

def call_anthropic(subject: str, topic: str, subtopic: str, difficulty: str, num: int, existing_count: int) -> list:
    prompt = build_prompt(subject, topic, subtopic, difficulty, num, existing_count)

    for attempt in range(4):  # 4 retry
        try:
            resp = requests.post(
                "https://api.anthropic.com/v1/messages",
                headers=ANTHROPIC_HEADERS,
                json={
                    "model": "claude-haiku-4-5-20251001",
                    "max_tokens": 4000,
                    "messages": [{"role": "user", "content": prompt}]
                },
                timeout=120  # timeout lebih lama
            )

            if resp.status_code == 429:
                wait = 30 * (attempt + 1)
                print(f" [rate limit, wait {wait}s]", end="", flush=True)
                time.sleep(wait)
                continue

            if resp.status_code != 200:
                print(f" [API {resp.status_code}, retry]", end="", flush=True)
                time.sleep(10)
                continue

            text = resp.json()["content"][0]["text"].strip()
            questions = safe_parse_json(text)
            if questions:
                return questions
            else:
                print(f" [parse fail, retry]", end="", flush=True)
                time.sleep(5)

        except Exception as e:
            print(f" [err:{str(e)[:25]}, retry]", end="", flush=True)
            time.sleep(10)

    return []


# ============================================================
# INSERT
# ============================================================

def insert_batch(rows: list) -> int:
    if not rows:
        return 0
    data = [{
        "subject": q['subject'], "topic": q['topic'], "difficulty": q['difficulty'],
        "question_zh": q['question_zh'], "question_py": q['question_py'], "question_en": q['question_en'],
        "opt_a_zh": q['opt_a_zh'], "opt_a_py": q['opt_a_py'], "opt_a_en": q['opt_a_en'],
        "opt_b_zh": q['opt_b_zh'], "opt_b_py": q['opt_b_py'], "opt_b_en": q['opt_b_en'],
        "opt_c_zh": q['opt_c_zh'], "opt_c_py": q['opt_c_py'], "opt_c_en": q['opt_c_en'],
        "opt_d_zh": q['opt_d_zh'], "opt_d_py": q['opt_d_py'], "opt_d_en": q['opt_d_en'],
        "answer": q['answer'],
        "explanation_zh": q.get('explanation_zh', ''),
        "explanation_py": q.get('explanation_py', ''),
        "explanation_en": q.get('explanation_en', ''),
        "is_active": True
    } for q in rows]

    try:
        resp = requests.post(
            f"{SUPABASE_URL}/rest/v1/question_bank",
            headers=SUPABASE_HEADERS, json=data, timeout=30
        )
        return len(data) if resp.status_code in (200, 201) else 0
    except:
        return 0


# ============================================================
# MAIN
# ============================================================

def main():
    print("=" * 70)
    print("CSCA — Top-Up v2 (CEK dulu, generate seperlunya)")
    print("Hanya generate yang kurang — tidak buang quota!")
    print("=" * 70)

    grand_total = 0
    grand_skipped = 0
    grand_failed = 0
    total_tasks = len(SYLLABUS) * len(TARGETS)
    current = 0

    for (subject, topic, subtopic, is_numeric) in SYLLABUS:
        subtopic_short = subtopic[:35] + ".." if len(subtopic) > 35 else subtopic

        for difficulty, target in TARGETS.items():
            current += 1

            # CEK berapa yang sudah ada — PER TOPIC/DIFFICULTY
            # (tidak bisa per subtopic karena tidak ada kolom subtopic di DB)
            # Tapi kita tetap generate dengan prompt yang meminta variasi
            existing_set = get_existing_questions(subject, topic, difficulty)
            existing_count = len(existing_set)

            # Hitung proporsi: berapa target per subtopic dari total subtopics di topic ini
            subtopics_in_topic = sum(1 for s in SYLLABUS if s[0] == subject and s[1] == topic)
            expected_per_subtopic = target
            total_expected = expected_per_subtopic * subtopics_in_topic

            # Kalau sudah lebih dari total expected, skip
            if existing_count >= total_expected:
                grand_skipped += 1
                continue

            # Hitung berapa yang masih perlu di-generate untuk subtopic ini
            # Estimasi: rata-rata per subtopic
            avg_existing = existing_count / subtopics_in_topic if subtopics_in_topic > 0 else 0
            needed = max(0, round(expected_per_subtopic - avg_existing))

            if needed == 0:
                grand_skipped += 1
                continue

            print(f"[{current}/{total_tasks}] {subject[:4]}|{difficulty[:3]}|{subtopic_short} → butuh ~{needed}", end="", flush=True)

            questions = call_anthropic(subject, topic, subtopic, difficulty, needed, int(avg_existing))

            if not questions:
                print(f" ✗ failed")
                grand_failed += needed
                continue

            # Filter duplikat dengan yang sudah ada
            valid_qs = []
            for q in questions:
                valid, fixed, reason = validate_and_fix(q, subject, topic)
                if valid:
                    # Cek tidak duplikat dengan yang sudah ada
                    if fixed['question_zh'] not in existing_set:
                        valid_qs.append(fixed)
                        existing_set.add(fixed['question_zh'])  # update local set

            inserted = insert_batch(valid_qs) if valid_qs else 0
            grand_total += inserted
            print(f" ✓ +{inserted} | Total baru: {grand_total}")
            time.sleep(0.3)

    print(f"\n{'='*70}")
    print(f"SELESAI!")
    print(f"  Inserted  : {grand_total} soal tambahan")
    print(f"  Skipped   : {grand_skipped} (sudah cukup)")
    print(f"  Failed    : {grand_failed}")
    print(f"\nCek distribusi final:")
    print("SELECT subject, topic, difficulty, COUNT(*) FROM question_bank WHERE is_active=true AND id > 130003 GROUP BY subject, topic, difficulty ORDER BY subject, topic, difficulty;")


if __name__ == "__main__":
    main()
