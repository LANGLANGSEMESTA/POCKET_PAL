"""
retry_easy_hard.py
==================
Retry HANYA yang ada di easy_hard_failed.txt
Langsung tembak — tidak scan semua concepts.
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
    "Easy": "1-step calculation, direct formula, simple numbers",
    "Hard": "3+ steps, conceptual traps, unit conversion, multiple formulas"
}

def load_failed():
    if not os.path.exists(FAILED_FILE):
        return []
    raw = open(FAILED_FILE, encoding='utf-8').read().splitlines()
    return list(dict.fromkeys(x.strip() for x in raw if x.strip()))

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

def make_prompt(subject, topic, concept, difficulty):
    numeric_topics = [
        "Mechanics", "Electromagnetism", "Thermodynamics", "Optics", "Modern Physics",
        "Basic Chemical Concepts and Calculations", "Functions", "Geometry and Algebra",
        "Probability and Statistics", "Sets and Inequalities"
    ]
    is_numeric = topic in numeric_topics
    guide = DIFFICULTY_GUIDE[difficulty]
    is_num_str = "true" if is_numeric else "false"

    prompt = f"CSCA exam. Generate ONE {difficulty} question.\n"
    prompt += f"Subject:{subject} Topic:{topic} Concept:{concept}\n"
    prompt += f"Difficulty:{difficulty} - {guide}\n"
    if is_numeric:
        prompt += "Use {A},{B},{C},{RESULT},{WRONG1},{WRONG2},{WRONG3} as placeholders.\n"
    else:
        prompt += "Conceptual: use real specific values.\n"
    prompt += "Trilingual ZH+PY(tone marks)+EN for ALL fields.\n"
    prompt += 'Return ONLY JSON:\n'
    prompt += '{"subject":"' + subject + '","topic":"' + topic + '","concept":"' + concept + '",'
    prompt += '"difficulty":"' + difficulty + '","is_numeric":' + is_num_str + ','
    prompt += '"question_zh":"","question_py":"","question_en":"",'
    prompt += '"opt_a_zh":"","opt_a_py":"","opt_a_en":"",'
    prompt += '"opt_b_zh":"","opt_b_py":"","opt_b_en":"",'
    prompt += '"opt_c_zh":"","opt_c_py":"","opt_c_en":"",'
    prompt += '"opt_d_zh":"","opt_d_py":"","opt_d_en":"",'
    prompt += '"answer":"A","formula":"","explanation_zh":"","explanation_py":"","explanation_en":""}'
    return prompt

def call_haiku(subject, topic, concept, difficulty):
    try:
        resp = requests.post(
            "https://api.anthropic.com/v1/messages",
            headers=HEADERS,
            json={
                "model": "claude-haiku-4-5-20251001",
                "max_tokens": 2500,
                "messages": [{"role": "user", "content": make_prompt(subject, topic, concept, difficulty)}]
            },
            timeout=60
        )
        if resp.status_code == 429:
            print(" [rate limit 30s]", end="", flush=True)
            time.sleep(30)
            return None
        if resp.status_code != 200:
            print(f" [{resp.status_code}:{resp.text[:50]}]", end="", flush=True)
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
    except Exception as ex:
        print(f" [err:{str(ex)[:20]}]", end="", flush=True)
        return None

def main():
    print("=" * 60)
    print("Retry Easy/Hard — langsung dari failed list")
    print("=" * 60)

    failed_all = load_failed()
    done = load_done()
    templates = load_templates()

    todo = [x for x in failed_all if x not in done]

    if not todo:
        print("Tidak ada yang perlu di-retry!")
        return

    print(f"\nDari failed list : {len(failed_all)}")
    print(f"Sudah selesai   : {len(failed_all) - len(todo)}")
    print(f"Akan di-retry   : {len(todo)}")
    print(f"Estimasi biaya  : {len(todo)} x $0.001 = ${len(todo)*0.001:.2f}")
    print(f"\nLanjut? (y/n): ", end="")

    if input().strip().lower() != 'y':
        print("Dibatalkan.")
        return

    print()
    success = 0
    failed = 0
    new_failed = []

    for i, key in enumerate(todo):
        parts = key.split("|")
        if len(parts) != 4:
            continue
        subject, topic, concept, difficulty = parts

        print(f"  [{i+1}/{len(todo)}] [{difficulty}] {concept[:45]}...", end="", flush=True)

        template = call_haiku(subject, topic, concept, difficulty)

        if template:
            templates.append(template)
            done.add(key)
            save_templates(templates)
            save_done(done)
            success += 1
            print(f" | Total: {len(templates)}")
        else:
            new_failed.append(key)
            failed += 1
            print(f" skip")

        time.sleep(0.5)

    if new_failed:
        with open(FAILED_FILE, 'w', encoding='utf-8') as f:
            f.write("\n".join(new_failed))
    else:
        if os.path.exists(FAILED_FILE):
            os.remove(FAILED_FILE)

    print(f"\n{'='*60}")
    print(f"Selesai!")
    print(f"  Berhasil : {success}")
    print(f"  Gagal    : {failed}")
    print(f"  Total templates: {len(templates)}")
    print(f"  Estimasi soal x30: {len(templates)*30:,}")

if __name__ == "__main__":
    main()
