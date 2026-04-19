# download_clipart_v2.py
import requests
from pathlib import Path

OUTPUT_DIR = Path("public/images/clipart")
OUTPUT_DIR.mkdir(parents=True, exist_ok=True)

# Dengan user-agent agar tidak diblokir
headers = {
    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36"
}

IMAGES = [
    {"name": "eat", "url": "https://cdn-icons-png.flaticon.com/512/706/706164.png"},
    {"name": "drink", "url": "https://cdn-icons-png.flaticon.com/512/1047/1047503.png"},
    {"name": "apple", "url": "https://cdn-icons-png.flaticon.com/512/415/415682.png"},
    {"name": "rice", "url": "https://cdn-icons-png.flaticon.com/512/1046/1046785.png"},
    {"name": "noodles", "url": "https://cdn-icons-png.flaticon.com/512/1046/1046786.png"},
    {"name": "water", "url": "https://cdn-icons-png.flaticon.com/512/2951/2951254.png"},
    {"name": "tea", "url": "https://cdn-icons-png.flaticon.com/512/414/414927.png"},
]

for img in IMAGES:
    try:
        response = requests.get(img["url"], headers=headers, timeout=10)
        if response.status_code == 200:
            file_path = OUTPUT_DIR / f"{img['name']}.png"
            with open(file_path, "wb") as f:
                f.write(response.content)
            print(f"✅ {img['name']}.png")
        else:
            print(f"❌ {img['name']} (HTTP {response.status_code})")
    except Exception as e:
        print(f"❌ {img['name']} - {e}")