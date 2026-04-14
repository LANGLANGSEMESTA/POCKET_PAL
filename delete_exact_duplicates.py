"""
CSCA Gateway — Delete Exact Duplicate Questions
Hapus soal yang question_zh PERSIS SAMA, simpan ID terkecil.

python delete_exact_duplicates.py
"""

import requests

SUPABASE_URL = "https://fcptvhbgrvnopcvcvrwm.supabase.co"
SUPABASE_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImZjcHR2aGJncnZub3BjdmN2cndtIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc3Mzc4NzQ0NCwiZXhwIjoyMDg5MzYzNDQ0fQ.b-H6QY-mZo2jDpqC7ddx-1DWea7RwZlcXMio-R74weU"

HEADERS = {
    "apikey": SUPABASE_KEY,
    "Authorization": f"Bearer {SUPABASE_KEY}",
    "Content-Type": "application/json",
}

def fetch_questions(subject: str) -> list:
    all_q = []
    page_size = 1000
    offset = 0
    print(f"  Fetching {subject}...", end="", flush=True)
    while True:
        try:
            resp = requests.get(
                f"{SUPABASE_URL}/rest/v1/question_bank",
                headers={**HEADERS, "Range": f"{offset}-{offset+page_size-1}"},
                params={
                    "select": "id,question_zh,subject",
                    "subject": f"eq.{subject}",
                    "is_active": "eq.true",
                    "order": "id.asc"
                },
                timeout=30
            )
            data = resp.json()
            if not data:
                break
            all_q.extend(data)
            print(".", end="", flush=True)
            if len(data) < page_size:
                break
            offset += page_size
        except Exception as e:
            print(f"\n  Error: {e}")
            break
    print(f" {len(all_q)} soal")
    return all_q

def find_exact_duplicates(questions: list) -> list:
    seen = {}  # question_zh -> min_id
    duplicates = []
    for q in questions:
        key = (q["question_zh"], q["subject"])
        if key not in seen:
            seen[key] = q["id"]
        else:
            # Simpan ID yang lebih besar (hapus), pertahankan yang lebih kecil
            if q["id"] > seen[key]:
                duplicates.append(q["id"])
            else:
                duplicates.append(seen[key])
                seen[key] = q["id"]
    return duplicates

def delete_batch(ids: list) -> int:
    deleted = 0
    batch_size = 100
    for i in range(0, len(ids), batch_size):
        batch = ids[i:i+batch_size]
        id_list = ",".join(str(id) for id in batch)
        try:
            resp = requests.delete(
                f"{SUPABASE_URL}/rest/v1/question_bank",
                headers={**HEADERS, "Prefer": "return=minimal"},
                params={"id": f"in.({id_list})"},
                timeout=30
            )
            if resp.status_code in (200, 204):
                deleted += len(batch)
                print(f"  Deleted batch {i//batch_size+1}: {len(batch)} ✓")
            else:
                print(f"  Error batch {i//batch_size+1}: {resp.status_code}")
        except Exception as e:
            print(f"  Error: {e}")
    return deleted

def main():
    print("=" * 50)
    print("CSCA — Delete Exact Duplicate Questions")
    print("=" * 50)

    total_deleted = 0
    for subject in ["Mathematics", "Physics", "Chemistry"]:
        print(f"\n🔍 {subject}...")
        questions = fetch_questions(subject)
        duplicates = find_exact_duplicates(questions)
        print(f"  Duplikat persis: {len(duplicates)}")
        if duplicates:
            deleted = delete_batch(duplicates)
            total_deleted += deleted
            print(f"  ✅ {deleted} soal dihapus permanen")
        else:
            print(f"  ✅ Tidak ada duplikat persis")

    print(f"\n✅ Total dihapus: {total_deleted} soal")

if __name__ == "__main__":
    main()
