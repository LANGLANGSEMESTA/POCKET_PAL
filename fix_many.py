# fix_many.py
import requests
from pathlib import Path

OUTPUT_DIR = Path("public/images/clipart")
OUTPUT_DIR.mkdir(parents=True, exist_ok=True)

headers = {
    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36"
}

# URL alternatif untuk gambar "many" (banyak)
# Mencari dari sumber lain
urls_to_try = [
    "https://cdn-icons-png.flaticon.com/512/6083/6083399.png",  # many stars
    "https://cdn-icons-png.flaticon.com/512/3274/3274590.png",  # original (404)
    "https://cdn-icons-png.flaticon.com/512/188/188987.png",    # group of people
    "https://cdn-icons-png.flaticon.com/512/2884/2884763.png",  # many dots
]

for url in urls_to_try:
    try:
        response = requests.get(url, headers=headers, timeout=10)
        if response.status_code == 200:
            file_path = OUTPUT_DIR / "many.png"
            with open(file_path, "wb") as f:
                f.write(response.content)
            print(f"✅ many.png berhasil dari: {url}")
            break
        else:
            print(f"❌ Gagal dari: {url} (HTTP {response.status_code})")
    except Exception as e:
        print(f"❌ Error: {url} - {e}")