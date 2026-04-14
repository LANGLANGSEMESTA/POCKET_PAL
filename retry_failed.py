"""
retry_failed.py
===============
Retry hanya concepts yang gagal, pakai Sonnet.
Langsung baca failed_concepts.txt + concepts_done.json
Tidak scan ulang ratusan concept yang sudah selesai.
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

def get_missing_concepts(done: set) -> list:
    """Baca failed_concepts.txt, deduplikat, filter yang belum done."""
    if not os.path.exists(FAILED_FILE):
        return []
    raw = open(FAILED_FILE, encoding='utf-8').read().splitlines()
    unique = list(dict.fromkeys(x.strip() for x in raw if x.strip()))
    missing = [x for x in unique if x not in done]
    return missing

def make_prompt(subject: str, topic: str, concept: str) -> str:
    numeric_topics = [
        "Mechanics", "Electromagnetism", "Thermodynamics", "Optics", "Modern Physics",
        "Basic Chemical Concepts and Calculations", "Functions", "Geometry and Algebra",
        "Probability and Statistics", "Sets and Inequalities"
    ]
    is_numeric = topic in numeric_topics

    if is_numeric:
        placeholder_instruction = """
PLACEHOLDER RULES:
- Use {A}, {B}, {C} for numeric values in the question
- Use {RESULT} for the correct answer value
- Use {WRONG1}, {WRONG2}, {WRONG3} for wrong option values
- Relationships must be mathematically correct
- Example for momentum: question has {A}kg and {B}m/s, RESULT={A}×{B}
"""
    else:
        placeholder_instruction = """
PLACEHOLDER RULES:
- Conceptual question — no numeric placeholders needed
- Generate complete question with specific real values
"""

    return f"""You are an expert CSCA exam question writer. Generate ONE complete trilingual question template.

Subject: {subject}
Topic: {topic}
Concept: {concept}
{"Numeric question with placeholders {A},{B},{RESULT},{WRONG1},{WRONG2},{WRONG3}" if is_numeric else "Conceptual question, no placeholders"}

REQUIREMENTS:
- Real-world context (lab, vehicles, nature, industry)
- TRILINGUAL: Chinese (zh) + Pinyin with tone marks (py) + English (en)
- For ALL fields: question, all 4 options, explanation
- Wrong options = common student mistakes
- Explanation: why correct is correct AND why each wrong option is wrong
- Answer field must match the correct option letter

Return ONLY valid JSON:
{{
  "subject": "{subject}",
  "topic": "{topic}",
  "concept": "{concept}",
  "difficulty": "Medium",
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

def call_sonnet(subject: str, topic: str, concept: str) -> dict | None:
    prompt = make_prompt(subject, topic, concept)
    for attempt in range(2):
        try:
            resp = requests.post(
                "https://api.anthropic.com/v1/messages",
                headers=HEADERS,
                json={
                    "model": "claude-sonnet-4-20250514",
                    "max_tokens": 2000,
                    "messages": [{"role": "user", "content": prompt}]
                },
                timeout=60
            )
            if resp.status_code == 429:
                print(" [rate limit, tunggu 30s]", end="", flush=True)
                time.sleep(30)
                continue
            if resp.status_code != 200:
                print(f" [error {resp.status_code}]", end="", flush=True)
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
        except Exception as ex:
            print(f" [ex: {str(ex)[:30]}]", end="", flush=True)
            time.sleep(3)
    return None

def main():
    print("=" * 60)
    print("Retry Failed Concepts — Sonnet")
    print("=" * 60)

    done = load_done()
    templates = load_templates()
    missing = get_missing_concepts(done)

    if not missing:
        print("✅ Tidak ada concept yang perlu di-retry!")
        return

    print(f"\nConcepts yang akan di-retry: {len(missing)}")
    for m in missing:
        print(f"  - {m}")

    cost = len(missing) * 0.015
    print(f"\nEstimasi biaya: {len(missing)} Sonnet calls × $0.015 = ${cost:.3f}")
    print(f"\nLanjut? (y/n): ", end="")
    if input().strip().lower() != 'y':
        print("Dibatalkan.")
        return

    print()
    success = 0
    failed = 0

    for i, concept_key in enumerate(missing):
        parts = concept_key.split("|")
        if len(parts) != 3:
            continue
        subject, topic, concept = parts

        print(f"  [{i+1}/{len(missing)}] {concept[:55]}...", end="", flush=True)

        template = call_sonnet(subject, topic, concept)

        if template:
            templates.append(template)
            done.add(concept_key)
            save_templates(templates)
            save_done(done)
            success += 1
            print(f" ✓ | Total: {len(templates)}")
        else:
            failed += 1
            print(f" ✗ skip")

        time.sleep(2)

    print(f"\n{'='*60}")
    print(f"✅ Selesai!")
    print(f"  Berhasil : {success}")
    print(f"  Gagal    : {failed}")
    print(f"  Total templates: {len(templates)}")
    print(f"\nJalankan script_expand_insert.py untuk expand ke Supabase!")

if __name__ == "__main__":
    main()
