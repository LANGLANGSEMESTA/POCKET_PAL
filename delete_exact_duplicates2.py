"""
CSCA Gateway — Delete Exact Duplicates (Physics + Chemistry)
Mathematics sudah selesai: 6260 dihapus.

python delete_exact_duplicates2.py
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
            if resp.status_code not in (200, 206):
                print(f"\n  HTTP Error: {resp.status_code}")
                break

            data = resp.json()

            # Pastikan data adalah list
            if not isinstance(data, list):
                print(f"\n  Unexpected response: {type(data)}")
                break

            if not data:
                break

            # Filter hanya item yang valid (dict dengan key yang dibutuhkan)
            valid = [q for q in data if isinstance(q, dict) and "id" in q and "question_zh" in q]
            all_q.extend(valid)
            print(".", end="", flush=True)

            if len(data) < page_size:
                break
            offset += page_size

        except Exception as e:
            print(f"\n  Error at offset {offset}: {e}")
            break

    print(f" {len(all_q)} soal")
    return all_q

def find_exact_duplicates(questions: list) -> list:
    seen = {}
    duplicates = []
    for q in questions:
        if not isinstance(q, dict):
            continue
        key = (q.get("question_zh", ""), q.get("subject", ""))
        qid = q.get("id")
        if not qid:
            continue
        if key not in seen:
            seen[key] = qid
        else:
            if qid > seen[key]:
                duplicates.append(qid)
            else:
                duplicates.append(seen[key])
                seen[key] = qid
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
                print(f"  Batch {i//batch_size+1}: {len(batch)} ✓")
            else:
                print(f"  Batch {i//batch_size+1}: Error {resp.status_code} (skip)")
        except Exception as e:
            print(f"  Batch {i//batch_size+1}: {e} (skip)")
    return deleted

def main():
    print("=" * 50)
    print("CSCA — Delete Exact Duplicates (Physics + Chemistry)")
    print("Mathematics: sudah selesai (6260 dihapus)")
    print("=" * 50)

    total_deleted = 0
    for subject in ["Physics", "Chemistry"]:
        print(f"\n🔍 {subject}...")
        questions = fetch_questions(subject)
        if not questions:
            print(f"  Tidak ada soal")
            continue
        duplicates = find_exact_duplicates(questions)
        print(f"  Duplikat persis: {len(duplicates)}")
        if duplicates:
            deleted = delete_batch(duplicates)
            total_deleted += deleted
            print(f"  ✅ {deleted} soal dihapus")
        else:
            print(f"  ✅ Tidak ada duplikat")

    print(f"\n✅ Total dihapus: {total_deleted} soal")
    print("\nCek di Supabase:")
    print("SELECT subject, COUNT(*) FROM question_bank WHERE is_active=true GROUP BY subject;")

if __name__ == "__main__":
    main()
