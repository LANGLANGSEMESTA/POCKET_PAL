"""
CSCA Gateway — Deduplicate Question Bank (Physics + Chemistry only)
Mathematics sudah selesai — script ini hanya proses Physics dan Chemistry.

python deduplicate_questions2.py
"""

import requests
import re
from collections import defaultdict

SUPABASE_URL = "https://fcptvhbgrvnopcvcvrwm.supabase.co"
SUPABASE_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImZjcHR2aGJncnZub3BjdmN2cndtIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc3Mzc4NzQ0NCwiZXhwIjoyMDg5MzYzNDQ0fQ.b-H6QY-mZo2jDpqC7ddx-1DWea7RwZlcXMio-R74weU"

HEADERS = {
    "apikey": SUPABASE_KEY,
    "Authorization": f"Bearer {SUPABASE_KEY}",
    "Content-Type": "application/json",
}

def normalize_question(text: str) -> str:
    if not text:
        return ""
    normalized = re.sub(r'\b\d+\.?\d*([eE][+-]?\d+)?\b', '#', text)
    normalized = re.sub(r'[₀-₉⁰-⁹]', '#', normalized)
    normalized = re.sub(r'\s+', ' ', normalized).strip()
    return normalized


def fetch_all_questions(subject: str) -> list:
    all_questions = []
    page_size = 1000
    offset = 0

    print(f"  Fetching {subject}...", end="", flush=True)

    while True:
        try:
            resp = requests.get(
                f"{SUPABASE_URL}/rest/v1/question_bank",
                headers={**HEADERS, "Range-Unit": "items", "Range": f"{offset}-{offset+page_size-1}"},
                params={
                    "select": "id,subject,topic,difficulty,question_zh",
                    "subject": f"eq.{subject}",
                    "is_active": "eq.true",
                    "order": "id.asc"
                },
                timeout=30
            )

            if resp.status_code not in (200, 206):
                print(f"\n  ERROR: {resp.status_code}")
                break

            data = resp.json()
            if not data:
                break

            all_questions.extend(data)
            print(".", end="", flush=True)

            if len(data) < page_size:
                break

            offset += page_size

        except Exception as e:
            print(f"\n  Connection error at offset {offset}: {e}")
            print(f"  Melanjutkan dengan {len(all_questions)} soal yang sudah di-fetch...")
            break

    print(f" {len(all_questions)} soal")
    return all_questions


def find_duplicates(questions: list):
    groups = defaultdict(list)

    for q in questions:
        key = (
            q["subject"],
            q["topic"],
            q["difficulty"],
            normalize_question(q["question_zh"])
        )
        groups[key].append(q["id"])

    ids_to_delete = []
    duplicate_groups = 0

    for key, ids in groups.items():
        if len(ids) > 1:
            duplicate_groups += 1
            ids_sorted = sorted(ids)
            ids_to_delete.extend(ids_sorted[1:])

    return ids_to_delete, duplicate_groups


def delete_questions_batch(ids: list) -> int:
    if not ids:
        return 0

    deleted = 0
    batch_size = 100

    for i in range(0, len(ids), batch_size):
        batch = ids[i:i+batch_size]
        id_list = ",".join(str(id) for id in batch)

        try:
            resp = requests.patch(
                f"{SUPABASE_URL}/rest/v1/question_bank",
                headers={**HEADERS, "Prefer": "return=minimal"},
                params={"id": f"in.({id_list})"},
                json={"is_active": False},
                timeout=30
            )

            if resp.status_code in (200, 204):
                deleted += len(batch)
                print(f"  Batch {i//batch_size + 1}: {len(batch)} soal ✓")
            else:
                print(f"  Batch {i//batch_size + 1}: ERROR {resp.status_code}")

        except Exception as e:
            print(f"  Batch {i//batch_size + 1}: Connection error — {e}")
            print(f"  Retry in 3 seconds...")
            import time
            time.sleep(3)
            try:
                resp = requests.patch(
                    f"{SUPABASE_URL}/rest/v1/question_bank",
                    headers={**HEADERS, "Prefer": "return=minimal"},
                    params={"id": f"in.({id_list})"},
                    json={"is_active": False},
                    timeout=30
                )
                if resp.status_code in (200, 204):
                    deleted += len(batch)
                    print(f"  Batch {i//batch_size + 1}: retry OK ✓")
            except:
                print(f"  Batch {i//batch_size + 1}: retry FAILED, skip")

    return deleted


def main():
    print("=" * 60)
    print("CSCA Gateway — Deduplicator (Physics + Chemistry)")
    print("Mathematics: sudah selesai (18,933 aktif)")
    print("=" * 60)

    # Hanya Physics dan Chemistry
    subjects = ["Physics", "Chemistry"]
    total_deleted = 0

    for subject in subjects:
        print(f"\n🔍 Analisis {subject}...")
        questions = fetch_all_questions(subject)

        if not questions:
            print(f"  Tidak ada soal untuk {subject}")
            continue

        ids_to_delete, duplicate_groups = find_duplicates(questions)

        print(f"  Template duplikat: {duplicate_groups} grup")
        print(f"  Soal akan di-deactivate: {len(ids_to_delete)}")

        if ids_to_delete:
            print(f"  Menghapus duplikat...")
            deleted = delete_questions_batch(ids_to_delete)
            total_deleted += deleted
            print(f"  ✅ {deleted} soal di-deactivate")
        else:
            print(f"  ✅ Tidak ada duplikat di {subject}")

    print("\n" + "=" * 60)
    print(f"✅ Selesai! Total di-deactivate: {total_deleted}")
    print("\n📊 Cek di Supabase SQL Editor:")
    print("""
SELECT subject, 
  COUNT(*) FILTER (WHERE is_active = true) as aktif,
  COUNT(*) FILTER (WHERE is_active = false) as nonaktif
FROM question_bank
GROUP BY subject;
    """)


if __name__ == "__main__":
    main()
