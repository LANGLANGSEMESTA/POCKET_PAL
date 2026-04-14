"""
swap_midtrans_production.py
===========================
Swap Midtrans sandbox ke production di 2 file:
1. supabase/functions/create-midtrans-transaction/index.ts
2. supabase/functions/payment-webhook/index.ts
"""

import os

FILES = [
    "supabase/functions/create-midtrans-transaction/index.ts",
    "supabase/functions/payment-webhook/index.ts",
]

REPLACEMENTS = [
    # URL sandbox → production
    (
        "https://app.sandbox.midtrans.com/snap/v1/transactions",
        "https://app.midtrans.com/snap/v1/transactions"
    ),
    # Server key sandbox → production
    (
        "Mid-server-hOTepeRi7xa8Q5Rvaf694lhu",
        "Mid-server-DblCx0YbhzKPFdApz_jLpsxL"
    ),
]

def main():
    print("=" * 55)
    print("Swap Midtrans Sandbox → Production")
    print("=" * 55)

    for filepath in FILES:
        if not os.path.exists(filepath):
            print(f"  FILE TIDAK DITEMUKAN: {filepath}")
            continue

        content = open(filepath, encoding='utf-8').read()
        original = content
        changed = 0

        for old, new in REPLACEMENTS:
            if old in content:
                content = content.replace(old, new)
                changed += 1
                print(f"  [{filepath}] Replaced: {old[:40]}...")

        if changed > 0:
            with open(filepath, 'w', encoding='utf-8') as f:
                f.write(content)
            print(f"  ✅ {filepath} — {changed} perubahan disimpan")
        else:
            print(f"  ℹ️  {filepath} — tidak ada yang perlu diubah (sudah production?)")

    print("\n✅ Selesai! Deploy ke Supabase:")
    print("   npx supabase functions deploy create-midtrans-transaction")
    print("   npx supabase functions deploy payment-webhook")

if __name__ == "__main__":
    main()
