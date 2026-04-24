# clean_questions.py
import json
import re

def is_question_valid(q):
    """Cek apakah soal valid (bukan generic placeholder)"""
    
    # 1. Cek pola generic yang TIDAK LAYAK
    generic_patterns = [
        r'关于.*的问题$',                    # "关于...的问题"
        r'按照.*的概念解答$',                # "按照...的概念解答"
        r'错误选项[123]',                   # "错误选项1" dll
        r'正确选项',                        # "正确选项"
    ]
    
    question = q.get('question_zh', '')
    explanation = q.get('explanation_zh', '')
    options = [
        q.get('opt_a_zh', ''),
        q.get('opt_b_zh', ''),
        q.get('opt_c_zh', ''),
        q.get('opt_d_zh', '')
    ]
    
    # Cek apakah question mengandung pola generic
    for pattern in generic_patterns:
        if re.search(pattern, question):
            return False, f"Generic question: {question[:50]}"
        if re.search(pattern, explanation):
            return False, f"Generic explanation: {explanation[:50]}"
    
    # Cek options - jika semua options hanya "错误选项X" atau "正确选项"
    invalid_options = ['错误选项1', '错误选项2', '错误选项3', '正确选项']
    option_invalid_count = sum(1 for opt in options if opt in invalid_options)
    if option_invalid_count >= 3:
        return False, f"Invalid options: {options}"
    
    # 3. Cek apakah soal terlalu pendek
    if len(question) < 20:
        return False, f"Question too short: {question}"
    
    # 4. Cek apakah ada formula atau angka (untuk numeric questions)
    if 'formula' in q and q.get('formula'):
        # Ada formula, berarti soal numeric - harus ada angka
        has_number = bool(re.search(r'\d+', question))
        if not has_number:
            return False, f"Numeric question without number: {question}"
    
    return True, "Valid"

def clean_questions_file(input_file, output_file, backup=True):
    """Bersihkan soal rusak dari file JSON"""
    
    print(f"\n📂 Loading {input_file}...")
    with open(input_file, 'r', encoding='utf-8') as f:
        questions = json.load(f)
    
    print(f"   Total questions: {len(questions)}")
    
    # Backup file asli
    if backup:
        backup_file = input_file.replace('.json', '_backup.json')
        with open(backup_file, 'w', encoding='utf-8') as f:
            json.dump(questions, f, ensure_ascii=False, indent=2)
        print(f"   Backup saved to: {backup_file}")
    
    # Filter soal valid
    valid_questions = []
    invalid_questions = []
    invalid_concepts = {}
    
    for q in questions:
        is_valid, reason = is_question_valid(q)
        if is_valid:
            valid_questions.append(q)
        else:
            invalid_questions.append(q)
            concept = q.get('concept', 'Unknown')
            if concept not in invalid_concepts:
                invalid_concepts[concept] = []
            invalid_concepts[concept].append(reason[:50])
    
    # Simpan soal valid
    with open(output_file, 'w', encoding='utf-8') as f:
        json.dump(valid_questions, f, ensure_ascii=False, indent=2)
    
    # Simpan soal yang dibuang (buat analisis)
    with open('deleted_questions.json', 'w', encoding='utf-8') as f:
        json.dump(invalid_questions, f, ensure_ascii=False, indent=2)
    
    print(f"\n{'='*50}")
    print(f"✅ CLEANING COMPLETE")
    print(f"{'='*50}")
    print(f"   Valid questions:   {len(valid_questions)}")
    print(f"   Deleted questions: {len(invalid_questions)}")
    print(f"   Kept: {len(valid_questions)/len(questions)*100:.1f}%")
    
    print(f"\n📊 CONCEPTS WITH MANY DELETED QUESTIONS:")
    for concept, reasons in sorted(invalid_concepts.items(), key=lambda x: -len(x[1])):
        if len(reasons) >= 10:  # Tampilkan yang lebih dari 10 soal rusak
            print(f"   {concept}: {len(reasons)} invalid questions")
            print(f"      Example: {reasons[0]}")
    
    # Simpan daftar konsep yang perlu diregenerate
    failed_concepts = list(invalid_concepts.keys())
    with open('concepts_to_regenerate.json', 'w', encoding='utf-8') as f:
        json.dump(failed_concepts, f, ensure_ascii=False, indent=2)
    
    print(f"\n📝 Concepts to regenerate: {len(failed_concepts)}")
    print(f"   Saved to: concepts_to_regenerate.json")
    
    return valid_questions, invalid_concepts

# Jalankan
if __name__ == "__main__":
    # Ganti dengan nama file Anda
    INPUT_FILE = "csca_questions_13k.json"
    OUTPUT_FILE = "csca_questions_cleaned.json"
    
    clean_questions_file(INPUT_FILE, OUTPUT_FILE, backup=True)