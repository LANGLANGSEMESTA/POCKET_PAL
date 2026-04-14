"""
generate_easy_hard.py
=====================
Generate Easy dan Hard templates untuk semua concepts.
Medium sudah ada 201 templates — tidak diulang.
1 concept = 2 Haiku calls (Easy + Hard)
Total: ~404 calls × $0.001 = ~$0.40
"""

import requests
import json
import os
import time

ANTHROPIC_KEY = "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"
TEMPLATES_FILE = "templates_new.json"
DONE_FILE = "easy_hard_done.json"
FAILED_FILE = "easy_hard_failed.txt"

HEADERS = {
    "x-api-key": ANTHROPIC_KEY,
    "anthropic-version": "2023-06-01",
    "Content-Type": "application/json"
}

DIFFICULTY_GUIDE = {
    "Easy": {
        "desc": "1-step calculation, direct formula application, simple clean numbers, straightforward context",
        "example": "直接套公式，数字简单，一步得出答案",
        "wrong_options": "common arithmetic mistakes, wrong formula, unit confusion"
    },
    "Hard": {
        "desc": "3+ steps, requires strategy, indirect information, conceptual traps, unit conversion needed, or combining multiple formulas",
        "example": "多步骤推导，有概念陷阱，需要转换单位或综合多个公式",
        "wrong_options": "plausible but wrong reasoning, sign errors, missed steps, common misconceptions"
    }
}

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


def make_prompt(subject, topic, concept, difficulty):
    guide = DIFFICULTY_GUIDE[difficulty]
    numeric_topics = [
        "Mechanics", "Electromagnetism", "Thermodynamics", "Optics", "Modern Physics",
        "Basic Chemical Concepts and Calculations", "Functions", "Geometry and Algebra",
        "Probability and Statistics", "Sets and Inequalities"
    ]
    is_numeric = topic in numeric_topics

    if is_numeric:
        placeholder_note = "Use {A},{B},{C} for numbers, {RESULT} for correct answer, {WRONG1},{WRONG2},{WRONG3} for wrong options."
    else:
        placeholder_note = "Conceptual question — use specific real values, no placeholders needed."

    return f"""You are an expert CSCA exam question writer. Generate ONE {difficulty.upper()} difficulty question.

Subject: {subject}
Topic: {topic}
Concept: {concept}
Difficulty: {difficulty}
Difficulty criteria: {guide['desc']}
Wrong options style: {guide['wrong_options']}

{placeholder_note}

CRITICAL: This must be genuinely {difficulty} difficulty — not Medium.
{"Easy = 1 step, direct formula, simple numbers" if difficulty == "Easy" else "Hard = multiple steps, conceptual traps, indirect information, unit conversion"}

TRILINGUAL required: Chinese (zh) + Pinyin with tone marks (py) + English (en) for ALL fields.

Return ONLY valid JSON:
{{
  "subject": "{subject}",
  "topic": "{topic}",
  "concept": "{concept}",
  "difficulty": "{difficulty}",
  "is_numeric": {"true" if is_numeric else "false"},
  "question_zh": "...",
  "question_py": "...",
  "question_en": "...",
  "opt_a_zh": "...",
  "opt_a_py": "...",
  "opt_a_en": "...",
  "opt_b_zh": "...",
  "opt_b_py": "...",
  "opt_b_en": "...",
  "opt_c_zh": "...",
  "opt_c_py": "...",
  "opt_c_en": "...",
  "opt_d_zh": "...",
  "opt_d_py": "...",
  "opt_d_en": "...",
  "answer": "A",
  "formula": "...",
  "explanation_zh": "...",
  "explanation_py": "...",
  "explanation_en": "..."
}}"""


def call_haiku(subject, topic, concept, difficulty):
    prompt = make_prompt(subject, topic, concept, difficulty)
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
            print(" [rate limit 30s]", end="", flush=True)
            time.sleep(30)
            return None
        if resp.status_code != 200:
            return None

        text = resp.json()["content"][0]["text"].strip()
        if "```json" in text:
            text = text.split("```json")[1].split("```")[0].strip()
        elif "```" in text:
            text = text.split("```")[1].split("```")[0].strip()
        s = text.find('{')
        e = text.rfind('}') + 1
        if e > s:
            result = json.loads(text[s:e])
            if result.get("question_zh") and result.get("answer") in ["A","B","C","D"]:
                return result
        return None
    except:
        return None


def load_done():
    if os.path.exists(DONE_FILE):
        try:
            return set(json.load(open(DONE_FILE, encoding='utf-8')))
        except:
            pass
    return set()

def save_done(done):
    with open(DONE_FILE, 'w', encoding='utf-8') as f:
        json.dump(list(done), f)

def load_templates():
    if os.path.exists(TEMPLATES_FILE):
        try:
            return json.load(open(TEMPLATES_FILE, encoding='utf-8'))
        except:
            pass
    return []

def save_templates(templates):
    with open(TEMPLATES_FILE, 'w', encoding='utf-8', errors='replace') as f:
        json.dump(templates, f, ensure_ascii=False, indent=2)

def log_failed(key):
    with open(FAILED_FILE, 'a', encoding='utf-8') as f:
        f.write(key + "\n")


def main():
    print("=" * 65)
    print("Generate Easy + Hard Templates")
    print("Medium sudah ada — tidak diulang")
    print("=" * 65)

    done = load_done()
    templates = load_templates()

    # Hitung yang perlu di-generate
    total_concepts = sum(len(c) for t in ALL_CONCEPTS.values() for c in t.values())
    needed = []
    for subject, topics in ALL_CONCEPTS.items():
        for topic, concepts in topics.items():
            for concept in concepts:
                for diff in ["Easy", "Hard"]:
                    key = f"{subject}|{topic}|{concept}|{diff}"
                    if key not in done:
                        needed.append((subject, topic, concept, diff, key))

    print(f"\nTotal concepts: {total_concepts}")
    print(f"Perlu generate: {len(needed)} templates (Easy + Hard per concept)")
    print(f"Sudah selesai : {len(done)}")
    print(f"\nEstimasi biaya: {len(needed)} calls × $0.001 = ${len(needed)*0.001:.2f}")
    print(f"Estimasi soal : {len(needed)} templates × 30 variasi = {len(needed)*30:,} soal tambahan")
    print(f"\nLanjut? (y/n): ", end="")

    if input().strip().lower() != 'y':
        print("Dibatalkan.")
        return

    print()
    success = 0
    failed = 0

    for i, (subject, topic, concept, diff, key) in enumerate(needed):
        print(f"  [{i+1}/{len(needed)}] [{diff}] {concept[:45]}...", end="", flush=True)

        template = call_haiku(subject, topic, concept, diff)

        if template:
            templates.append(template)
            done.add(key)
            save_templates(templates)
            save_done(done)
            success += 1
            print(f" ✓ | Total: {len(templates)}")
        else:
            log_failed(key)
            failed += 1
            print(f" ✗ skip")

        time.sleep(0.5)

    print(f"\n{'='*65}")
    print(f"✅ Selesai!")
    print(f"  Berhasil: {success} templates")
    print(f"  Gagal   : {failed} (lihat {FAILED_FILE})")
    print(f"  Total templates sekarang: {len(templates)}")
    print(f"  Estimasi soal setelah expand: {len(templates) * 30:,}")


if __name__ == "__main__":
    main()
