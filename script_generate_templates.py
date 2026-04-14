"""
script_generate_templates.py
============================
FASE 1: Haiku generate template lengkap per concept
- 1 concept = 1 Haiku call (TIDAK PERNAH lebih)
- Fail = skip + catat di failed_concepts.txt (tidak retry)
- concepts_done mencegah duplikat 100%
- Print estimasi biaya + minta approval sebelum jalan
- Checkpoint per concept — aman kalau putus

Hasil: templates.json berisi template lengkap siap di-expand Python
"""

import requests
import json
import os
import time

ANTHROPIC_KEY = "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"
TEMPLATES_FILE = "templates_new.json"
DONE_FILE = "concepts_done.json"
FAILED_FILE = "failed_concepts.txt"

HEADERS = {
    "x-api-key": ANTHROPIC_KEY,
    "anthropic-version": "2023-06-01",
    "Content-Type": "application/json"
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


# ============================================================
# PROMPT TEMPLATE
# ============================================================

def make_prompt(subject: str, topic: str, concept: str) -> str:
    """
    Minta Haiku generate 1 template lengkap dengan placeholder.
    Placeholder: {M}, {V}, {F}, {A}, {B}, {N} dll untuk angka.
    Python nanti ganti placeholder dengan angka nyata.
    """

    # Tentukan apakah soal numerik atau konseptual
    numeric_topics = [
        "Mechanics", "Electromagnetism", "Thermodynamics", "Optics", "Modern Physics",
        "Basic Chemical Concepts and Calculations", "Functions", "Geometry and Algebra",
        "Probability and Statistics", "Sets and Inequalities"
    ]
    is_numeric = topic in numeric_topics

    if is_numeric:
        placeholder_instruction = """
PLACEHOLDER RULES (critical):
- Use {A}, {B}, {C}, {D}, {E} for numeric values in the question
- Use {RESULT} for the calculated answer (correct option)
- Use {WRONG1}, {WRONG2}, {WRONG3} for wrong option values
- Python will replace these with real numbers, so keep formulas consistent
- Example: "质量为{A}kg的物体以{B}m/s运动，动量为多少？"
  correct answer: "{RESULT} N·s" where RESULT = A × B
  wrong options: "{WRONG1} N·s", "{WRONG2} N·s", "{WRONG3} N·s"
- The placeholder relationship MUST be mathematically correct
- In explanation, show the formula and calculation using placeholders
"""
    else:
        placeholder_instruction = """
PLACEHOLDER RULES:
- This is a conceptual question — NO numeric placeholders needed
- Generate specific, complete question with real values
- All 4 options should be plausible but only one correct
"""

    return f"""You are an expert CSCA exam question writer. Generate ONE complete question template for:

Subject: {subject}
Topic: {topic}  
Concept: {concept}

{placeholder_instruction}

REQUIREMENTS:
- Difficulty: Mix of Easy/Medium/Hard (pick one appropriate for this concept)
- Real-world context (laboratory, vehicles, nature, industry, daily life)
- All text TRILINGUAL: Chinese (zh), Pinyin with tone marks (py), English (en)
- Wrong options must be common student mistakes (plausible but wrong)
- Explanation must explain WHY each wrong option is wrong

Return ONLY valid JSON (no markdown, no extra text):
{{
  "subject": "{subject}",
  "topic": "{topic}",
  "concept": "{concept}",
  "difficulty": "Medium",
  "is_numeric": {"true" if is_numeric else "false"},
  "question_zh": "Chinese question with {{A}}, {{B}} placeholders if numeric",
  "question_py": "Pinyin of question_zh with tone marks",
  "question_en": "English translation",
  "opt_a_zh": "{{RESULT}} unit" or "Chinese option A",
  "opt_a_py": "Pinyin of opt_a_zh",
  "opt_a_en": "English of opt_a",
  "opt_b_zh": "{{WRONG1}} unit" or "Chinese option B",
  "opt_b_py": "Pinyin of opt_b_zh",
  "opt_b_en": "English of opt_b",
  "opt_c_zh": "{{WRONG2}} unit" or "Chinese option C",
  "opt_c_py": "Pinyin of opt_c_zh",
  "opt_c_en": "English of opt_c",
  "opt_d_zh": "{{WRONG3}} unit" or "Chinese option D",
  "opt_d_py": "Pinyin of opt_d_zh",
  "opt_d_en": "English of opt_d",
  "answer": "A",
  "formula": "p = mv = {{A}} × {{B}} = {{RESULT}}",
  "explanation_zh": "Chinese explanation with formula and why wrong options are wrong",
  "explanation_py": "Pinyin of explanation_zh",
  "explanation_en": "English explanation"
}}"""


# ============================================================
# API CALL — 1x per concept, fail = skip
# ============================================================

def call_haiku(subject: str, topic: str, concept: str) -> dict | None:
    prompt = make_prompt(subject, topic, concept)

    try:
        resp = requests.post(
            "https://api.anthropic.com/v1/messages",
            headers=HEADERS,
            json={
                "model": "claude-haiku-4-5-20251001",
                "max_tokens": 2000,
                "messages": [{"role": "user", "content": prompt}]
            },
            timeout=60
        )

        if resp.status_code == 429:
            print(" [rate limit, tunggu 30s]", end="", flush=True)
            time.sleep(30)
            return None  # Skip, tidak retry

        if resp.status_code != 200:
            print(f" [API error {resp.status_code}]", end="", flush=True)
            return None  # Skip, tidak retry

        text = resp.json()["content"][0]["text"].strip()

        # Clean JSON
        if "```json" in text:
            text = text.split("```json")[1].split("```")[0].strip()
        elif "```" in text:
            text = text.split("```")[1].split("```")[0].strip()

        s = text.find('{')
        e = text.rfind('}') + 1
        if e > s:
            result = json.loads(text[s:e])
            # Validasi minimal
            if result.get("question_zh") and result.get("answer") in ["A","B","C","D"]:
                return result

        return None

    except Exception as ex:
        print(f" [error: {str(ex)[:30]}]", end="", flush=True)
        return None  # Skip, tidak retry


# ============================================================
# CHECKPOINT
# ============================================================

def load_done() -> set:
    if os.path.exists(DONE_FILE):
        try:
            with open(DONE_FILE, 'r', encoding='utf-8') as f:
                return set(json.load(f))
        except:
            pass
    return set()

def save_done(done: set):
    with open(DONE_FILE, 'w', encoding='utf-8') as f:
        json.dump(list(done), f)

def load_templates() -> list:
    if os.path.exists(TEMPLATES_FILE):
        try:
            with open(TEMPLATES_FILE, 'r', encoding='utf-8') as f:
                return json.load(f)
        except:
            pass
    return []

def save_templates(templates: list):
    with open(TEMPLATES_FILE, 'w', encoding='utf-8', errors='replace') as f:
        json.dump(templates, f, ensure_ascii=False, indent=2)

def log_failed(concept_key: str):
    with open(FAILED_FILE, 'a', encoding='utf-8') as f:
        f.write(concept_key + "\n")


# ============================================================
# MAIN
# ============================================================

def main():
    print("=" * 65)
    print("Script Generate Templates — CSCA Gateway")
    print("Model: claude-haiku-4-5-20251001")
    print("=" * 65)

    # Hitung total concepts
    total_concepts = sum(
        len(concepts)
        for topics in ALL_CONCEPTS.values()
        for concepts in topics.values()
    )

    # Load checkpoint
    concepts_done = load_done()
    templates = load_templates()
    remaining = total_concepts - len(concepts_done)

    print(f"\nTotal concepts: {total_concepts}")
    print(f"Sudah selesai: {len(concepts_done)}")
    print(f"Sisa         : {remaining}")
    print(f"\nEstimasi biaya: {remaining} calls × $0.001 = ${remaining * 0.001:.3f}")
    print(f"Worst case   : ${remaining * 0.002:.3f}")
    print(f"Hasil        : ~{remaining * 30:,} soal setelah expand ×30 di Script 2")

    if remaining == 0:
        print("\n✅ Semua concept sudah selesai!")
        return

    print(f"\nLanjut? (y/n): ", end="")
    ans = input().strip().lower()
    if ans != 'y':
        print("Dibatalkan.")
        return

    print("\n" + "=" * 65)

    current = 0
    success = 0
    failed = 0

    for subject, topics in ALL_CONCEPTS.items():
        print(f"\n📚 {subject}")

        for topic, concepts in topics.items():
            print(f"\n  📖 {topic} ({len(concepts)} concepts)")

            for concept in concepts:
                current += 1
                concept_key = f"{subject}|{topic}|{concept}"

                # SKIP kalau sudah selesai
                if concept_key in concepts_done:
                    print(f"    [{current}/{total_concepts}] SKIP: {concept[:50]}")
                    continue

                print(f"    [{current}/{total_concepts}] {concept[:55]}...", end="", flush=True)

                # 1x Haiku call — fail = skip, tidak retry
                template = call_haiku(subject, topic, concept)

                if template:
                    templates.append(template)
                    concepts_done.add(concept_key)
                    save_templates(templates)
                    save_done(concepts_done)
                    success += 1
                    print(f" ✓ | Total: {len(templates)}")
                else:
                    log_failed(concept_key)
                    failed += 1
                    print(f" ✗ (skip)")

                time.sleep(0.5)

    print(f"\n{'='*65}")
    print(f"✅ Selesai!")
    print(f"  Berhasil : {success} templates")
    print(f"  Gagal    : {failed} concepts (lihat {FAILED_FILE})")
    print(f"  Total    : {len(templates)} templates di {TEMPLATES_FILE}")
    print(f"\nJalankan script_expand_insert.py untuk expand ke Supabase!")


if __name__ == "__main__":
    main()
