# cek_sisa_soal.py
import json

with open('csca_questions_cleaned.json', 'r', encoding='utf-8') as f:
    questions = json.load(f)

print(f"📊 Total soal setelah cleaning: {len(questions)}")
print(f"\n📚 Distribusi per topic:")
topics = {}
for q in questions:
    topic = q.get('topic', 'Unknown')
    topics[topic] = topics.get(topic, 0) + 1

for topic, count in sorted(topics.items(), key=lambda x: -x[1]):
    print(f"   {topic}: {count} soal")

print(f"\n📚 Distribusi per difficulty:")
difficulties = {}
for q in questions:
    diff = q.get('difficulty', 'Unknown')
    difficulties[diff] = difficulties.get(diff, 0) + 1

for diff, count in difficulties.items():
    print(f"   {diff}: {count} soal")