"""
fix_exam_results.py
===================
Fix kolom time_spent_sec → time_spent_seconds di ExamResults.tsx
"""

FILE = "src/components/Results/ExamResults.tsx"

def main():
    print("=" * 55)
    print("Fix ExamResults.tsx — time_spent_sec → time_spent_seconds")
    print("=" * 55)

    with open(FILE, 'r', encoding='utf-8') as f:
        content = f.read()

    changes = 0

    # Fix 1: interface field
    old = "  time_spent_sec: number;"
    new = "  time_spent_seconds: number;"
    if old in content:
        content = content.replace(old, new)
        changes += 1
        print("  ✅ Interface field fixed")

    # Fix 2: select query
    old = ".select('question_id, selected_answer, is_correct, time_spent_sec')"
    new = ".select('question_id, selected_answer, is_correct, time_spent_seconds')"
    if old in content:
        content = content.replace(old, new)
        changes += 1
        print("  ✅ Select query fixed")

    # Fix 3: mapping
    old = "time_spent_sec: answer?.time_spent_sec || 0,"
    new = "time_spent_seconds: answer?.time_spent_seconds || 0,"
    if old in content:
        content = content.replace(old, new)
        changes += 1
        print("  ✅ Mapping fixed")

    # Fix 4: usage in render
    old = "const isSlowAnswer = q.time_spent_sec > 90;"
    new = "const isSlowAnswer = q.time_spent_seconds > 90;"
    if old in content:
        content = content.replace(old, new)
        changes += 1
        print("  ✅ Render usage fixed")

    # Fix 5: display
    old = "{q.time_spent_sec}s"
    new = "{q.time_spent_seconds}s"
    if old in content:
        content = content.replace(old, new)
        changes += 1
        print("  ✅ Display fixed")

    if changes > 0:
        with open(FILE, 'w', encoding='utf-8') as f:
            f.write(content)
        print(f"\n  ✅ {changes} perubahan disimpan")
    else:
        print("\n  ℹ️  Tidak ada yang perlu diubah")

if __name__ == "__main__":
    main()
