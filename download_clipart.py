import requests
import os
from pathlib import Path

# ==========================================
# KONFIGURASI
# ==========================================
# Folder tujuan menyimpan gambar
OUTPUT_DIR = Path("public/images/clipart")
OUTPUT_DIR.mkdir(parents=True, exist_ok=True)

# Daftar gambar yang dibutuhkan (Nama file dan URL sumber)
# NOTE: Ini adalah contoh URL statis dari repositori CDN.
# Saya menggunakan placeholder URL karena ClipSafari tidak menyediakan API langsung.
# Jika kamu punya sumber URL lain (misal: CDN sendiri atau repo GitHub), ganti di sini.
IMAGES = [
    {"name": "eat", "url": "https://cdn.pixabay.com/photo/2012/04/12/20/10/eating-30401_640.png"},
    {"name": "drink", "url": "https://cdn.pixabay.com/photo/2012/04/24/16/13/drinking-40355_640.png"},
    {"name": "school", "url": "https://cdn-icons-png.flaticon.com/512/1995/1995576.png"},
    {"name": "car", "url": "https://cdn-icons-png.flaticon.com/512/3096/3096030.png"},
    {"name": "book", "url": "https://cdn-icons-png.flaticon.com/512/337/337946.png"},
    {"name": "phone", "url": "https://cdn-icons-png.flaticon.com/512/126/126341.png"},
    {"name": "computer", "url": "https://cdn-icons-png.flaticon.com/512/2933/2933245.png"},
    {"name": "hospital", "url": "https://cdn-icons-png.flaticon.com/512/3063/3063421.png"},
    {"name": "supermarket", "url": "https://cdn-icons-png.flaticon.com/512/1046/1046784.png"},
    {"name": "bicycle", "url": "https://cdn-icons-png.flaticon.com/512/3097/3097002.png"},
    # 🚀 Tambahkan lebih banyak gambar sesuai kebutuhan (total 50-100)
]

def download_images():
    """Download gambar dari daftar URL"""
    print(f"📁 Menyimpan gambar ke: {OUTPUT_DIR.absolute()}")
    
    for img in IMAGES:
        try:
            response = requests.get(img["url"], timeout=10)
            if response.status_code == 200:
                file_path = OUTPUT_DIR / f"{img['name']}.png"
                with open(file_path, "wb") as f:
                    f.write(response.content)
                print(f"✅ Download: {img['name']}.png")
            else:
                print(f"❌ Gagal: {img['name']} (HTTP {response.status_code})")
        except Exception as e:
            print(f"❌ Error: {img['name']} - {e}")

if __name__ == "__main__":
    download_images()
    print("\n🎉 Selesai! Cek folder public/images/clipart/")