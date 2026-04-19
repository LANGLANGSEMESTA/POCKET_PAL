import json
with open('hsk_questions/listening/l1_p2_questions.json', 'r', encoding='utf-8') as f:
    data = json.load(f)
print(f'Total soal: {len(data)}')
for i, q in enumerate(data[:3]):
    print(f'{i+1}. {q["audio_script"]} -> {q["correct_answer"]}')
