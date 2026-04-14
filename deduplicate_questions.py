"""
CSCA Gateway — Deduplicate Question Bank
Deteksi soal yang template-nya sama (hanya beda angka) dan hapus duplikat.
Simpan hanya 1 soal per template unik per topic+difficulty.

pip install requests
python deduplicate_questions.py
"""

import requests
import re
import json
from collections import defaultdict

SUPABASE_URL = "https://fcptvhbgrvnopcvcvrwm.supabase.co"
SUPABASE_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImZjcHR2aGJncnZub3BjdmN2cndtIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc3Mzc4NzQ0NCwiZXhwIjoyMDg5MzYzNDQ0fQ.b-H6QY-mZo2jDpqC7ddx-1DWea7RwZlcXMio-R74weU"

HEADERS = {
    "apikey": SUPABASE_KEY,
    "Authorization": f"Bearer {SUPABASE_KEY}",
    "Content-Type": "application/json",
}

# ============================================================
# Normalize soal — ganti semua angka dengan placeholder
# Sehingga "0.05 mol in 0.1 L" == "0.05 mol in 0.25 L"
# ============================================================
def normalize_question(text: str) -> str:
    if not text:
        return ""
    # Ganti semua angka (integer, decimal, fraction, scientific) dengan #
    normalized = re.sub(
        r'\b\d+\.?\d*([eE][+-]?\d+)?\b',
        '#',
        text
    )
    # Ganti subscript/superscript numbers
    normalized = re.sub(r'[₀-₉⁰-⁹]', '#', normalized)
    # Normalize whitespace
    normalized = re.sub(r'\s+', ' ', normalized).strip()
    return normalized


def fetch_all_questions(subject: str) -> list:
    """Fetch semua soal per subject dengan pagination."""
    all_questions = []
    page_size = 1000
    offset = 0

    print(f"  Fetching {subject}...", end="", flush=True)

    while True:
        resp = requests.get(
            f"{SUPABASE_URL}/rest/v1/question_bank",
            headers={**HEADERS, "Range-Unit": "items", "Range": f"{offset}-{offset+page_size-1}"},
            params={
                "select": "id,subject,topic,difficulty,question_zh",
                "subject": f"eq.{subject}",
                "is_active": "eq.true",
                "order": "id.asc"
            }
        )

        if resp.status_code not in (200, 206):
            print(f"\n  ERROR fetching {subject}: {resp.status_code}")
            break

        data = resp.json()
        if not data:
            break

        all_questions.extend(data)
        print(".", end="", flush=True)

        if len(data) < page_size:
            break

        offset += page_size

    print(f" {len(all_questions)} soal")
    return all_questions


def find_duplicates(questions: list) -> list:
    """
    Temukan ID soal duplikat berdasarkan template yang sama.
    Untuk setiap grup template+topic+difficulty, simpan 1 soal, hapus sisanya.
    """
    # Group by: subject + topic + difficulty + normalized_question
    groups = defaultdict(list)

    for q in questions:
        key = (
            q["subject"],
            q["topic"],
            q["difficulty"],
            normalize_question(q["question_zh"])
        )
        groups[key].append(q["id"])

    # Kumpulkan ID yang akan dihapus (semua kecuali yang pertama per grup)
    ids_to_delete = []
    duplicate_groups = 0

    for key, ids in groups.items():
        if len(ids) > 1:
            duplicate_groups += 1
            # Simpan ID terkecil (paling lama), hapus sisanya
            ids_sorted = sorted(ids)
            ids_to_delete.extend(ids_sorted[1:])

    return ids_to_delete, duplicate_groups


def delete_questions_batch(ids: list) -> int:
    """Hapus soal berdasarkan ID dalam batch."""
    if not ids:
        return 0

    deleted = 0
    batch_size = 100

    for i in range(0, len(ids), batch_size):
        batch = ids[i:i+batch_size]
        id_list = ",".join(str(id) for id in batch)

        resp = requests.patch(
            f"{SUPABASE_URL}/rest/v1/question_bank",
            headers={**HEADERS, "Prefer": "return=minimal"},
            params={"id": f"in.({id_list})"},
            json={"is_active": False}
        )

        if resp.status_code in (200, 204):
            deleted += len(batch)
            print(f"  Deactivated batch {i//batch_size + 1}: {len(batch)} soal")
        else:
            print(f"  ERROR batch {i//batch_size + 1}: {resp.status_code} — {resp.text[:100]}")

    return deleted


def get_stats():
    """Ambil statistik terkini."""
    resp = requests.get(
        f"{SUPABASE_URL}/rest/v1/question_bank",
        headers=HEADERS,
        params={
            "select": "subject,is_active",
            "is_active": "eq.true",
        }
    )
    # Pakai count endpoint
    for subject in ["Mathematics", "Physics", "Chemistry"]:
        resp = requests.get(
            f"{SUPABASE_URL}/rest/v1/question_bank",
            headers={**HEADERS, "Prefer": "count=exact", "Range": "0-0"},
            params={
                "subject": f"eq.{subject}",
                "is_active": "eq.true",
            }
        )
        content_range = resp.headers.get("Content-Range", "?")
        total = content_range.split("/")[-1] if "/" in content_range else "?"
        print(f"  {subject}: {total} soal aktif")


def main():
    print("=" * 60)
    print("CSCA Gateway — Question Bank Deduplicator")
    print("=" * 60)

    print("\n📊 Stats sebelum deduplikasi:")
    get_stats()

    subjects = ["Mathematics", "Physics", "Chemistry"]
    total_duplicates = 0
    total_deleted = 0

    for subject in subjects:
        print(f"\n🔍 Analisis {subject}...")
        questions = fetch_all_questions(subject)

        if not questions:
            print(f"  Tidak ada soal untuk {subject}")
            continue

        ids_to_delete, duplicate_groups = find_duplicates(questions)
        total_duplicates += len(ids_to_delete)

        print(f"  Template duplikat ditemukan: {duplicate_groups} grup")
        print(f"  Soal yang akan di-deactivate: {len(ids_to_delete)}")

        if ids_to_delete:
            print(f"  Menghapus duplikat {subject}...")
            deleted = delete_questions_batch(ids_to_delete)
            total_deleted += deleted
            print(f"  ✅ {deleted} soal di-deactivate")
        else:
            print(f"  ✅ Tidak ada duplikat template di {subject}")

    print("\n" + "=" * 60)
    print(f"✅ Selesai!")
    print(f"   Total duplikat ditemukan: {total_duplicates}")
    print(f"   Total soal di-deactivate: {total_deleted}")

    print("\n📊 Stats setelah deduplikasi:")
    get_stats()

    print("\nCatatan: Soal tidak dihapus permanen, hanya is_active=False")
    print("Bisa di-restore dengan SET is_active=True jika diperlukan")


if __name__ == "__main__":
    main()
