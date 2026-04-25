# cek_hasil.py
import json

with open('final_math_questions.json', 'r', encoding='utf-8') as f:
    questions = json.load(f)

print(f"📊 Total soal: {len(questions)}")
print(f"\n{'='*60}")
print("📝 5 SAMPLE QUESTIONS")
print(f"{'='*60}\n")

for i, q in enumerate(questions[:5], 1):
    print(f"\n--- SOAL {i} ---")
    print(f"Concept: {q.get('concept')}")
    print(f"Topic: {q.get('topic')}")
    print(f"\nQuestion ZH: {q.get('question_zh')}")
    print(f"Question PY: {q.get('question_py')}")
    print(f"\nOptions:")
    print(f"  A. {q.get('opt_a_zh')}")
    print(f"  B. {q.get('opt_b_zh')}")
    print(f"  C. {q.get('opt_c_zh')}")
    print(f"  D. {q.get('opt_d_zh')}")
    print(f"\nAnswer: {q.get('answer')}")
    print(f"Formula: {q.get('formula')}")
    print(f"\nExplanation: {q.get('explanation_zh')[:150]}...")
    print("-"*60)