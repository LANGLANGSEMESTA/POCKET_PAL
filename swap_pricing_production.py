"""
swap_pricing_production.py
==========================
Update PricingSection.tsx ke production:
1. Snap.js URL sandbox → production
2. Client Key sandbox → production  
3. Hapus blok ALLOWED_TESTERS
"""

import re

FILE = "src/components/Pricing/PricingSection.tsx"

def main():
    print("=" * 55)
    print("Swap PricingSection → Production")
    print("=" * 55)

    with open(FILE, 'r', encoding='utf-8') as f:
        content = f.read()

    original = content
    changes = 0

    # 1. Snap.js URL sandbox → production
    old_url = "https://app.sandbox.midtrans.com/snap/snap.js"
    new_url = "https://app.midtrans.com/snap/snap.js"
    if old_url in content:
        content = content.replace(old_url, new_url)
        changes += 1
        print(f"  ✅ Snap.js URL → production")
    else:
        print(f"  ℹ️  Snap.js URL sudah production atau tidak ditemukan")

    # 2. Client Key sandbox → production
    old_key = "Mid-client-toFuUska7vlgdsqx"
    new_key = "Mid-client-eA5hF-nhpgdwrUIv"
    if old_key in content:
        content = content.replace(old_key, new_key)
        changes += 1
        print(f"  ✅ Client Key → production")
    else:
        print(f"  ℹ️  Client Key sudah production atau tidak ditemukan")

    # 3. Hapus blok ALLOWED_TESTERS
    pattern = r'\n\s*// TEMPORARY[^\n]*\n.*?// END TEMPORARY\n'
    match = re.search(pattern, content, re.DOTALL)
    if match:
        content = content[:match.start()] + "\n" + content[match.end():]
        changes += 1
        print(f"  ✅ Blok ALLOWED_TESTERS dihapus")
    else:
        print(f"  ℹ️  Blok ALLOWED_TESTERS tidak ditemukan (sudah dihapus?)")

    if changes > 0:
        with open(FILE, 'w', encoding='utf-8') as f:
            f.write(content)
        print(f"\n  ✅ {FILE} — {changes} perubahan disimpan")
        print(f"\nJangan lupa build ulang:")
        print(f"  npm run build")
        print(f"  deploy ke Vercel/hosting kamu")
    else:
        print(f"\n  ℹ️  Tidak ada perubahan — sudah production?")

if __name__ == "__main__":
    main()
