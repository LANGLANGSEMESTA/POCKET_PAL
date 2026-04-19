import requests
import time
from pathlib import Path

# ==========================================
# KONFIGURASI
# ==========================================
OUTPUT_DIR = Path("public/images/clipart")
OUTPUT_DIR.mkdir(parents=True, exist_ok=True)

# User-Agent biar tidak diblokir
headers = {
    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36"
}

# ==========================================
# 55 GAMBAR SISANYA (dari berbagai sumber)
# ==========================================

IMAGES = [
    # TINDAKAN (Actions) - 13 gambar
    {"name": "see", "url": "https://cdn-icons-png.flaticon.com/512/159/159604.png"},
    {"name": "listen", "url": "https://cdn-icons-png.flaticon.com/512/3271/3271109.png"},
    {"name": "speak", "url": "https://cdn-icons-png.flaticon.com/512/3047/3047925.png"},
    {"name": "walk", "url": "https://cdn-icons-png.flaticon.com/512/2737/2737973.png"},
    {"name": "come", "url": "https://cdn-icons-png.flaticon.com/512/2737/2737956.png"},
    {"name": "go", "url": "https://cdn-icons-png.flaticon.com/512/2737/2737954.png"},
    {"name": "buy", "url": "https://cdn-icons-png.flaticon.com/512/3135/3135739.png"},
    {"name": "sell", "url": "https://cdn-icons-png.flaticon.com/512/3388/3388847.png"},
    {"name": "sit", "url": "https://cdn-icons-png.flaticon.com/512/3415/3415593.png"},
    {"name": "stand", "url": "https://cdn-icons-png.flaticon.com/512/3415/3415586.png"},
    {"name": "open", "url": "https://cdn-icons-png.flaticon.com/512/2737/2737926.png"},
    {"name": "close", "url": "https://cdn-icons-png.flaticon.com/512/2737/2737923.png"},
    {"name": "take", "url": "https://cdn-icons-png.flaticon.com/512/2737/2737952.png"},
    
    # OBJEK (Objects) - 11 gambar (karena bicycle sudah ada)
    {"name": "tv", "url": "https://cdn-icons-png.flaticon.com/512/2933/2933264.png"},
    {"name": "pen", "url": "https://cdn-icons-png.flaticon.com/512/337/337947.png"},
    {"name": "table", "url": "https://cdn-icons-png.flaticon.com/512/3551/3551607.png"},
    {"name": "chair", "url": "https://cdn-icons-png.flaticon.com/512/3551/3551592.png"},
    {"name": "door", "url": "https://cdn-icons-png.flaticon.com/512/3308/3308758.png"},
    {"name": "window", "url": "https://cdn-icons-png.flaticon.com/512/3308/3308734.png"},
    {"name": "motorcycle", "url": "https://cdn-icons-png.flaticon.com/512/3097/3097006.png"},
    {"name": "train", "url": "https://cdn-icons-png.flaticon.com/512/3096/3096037.png"},
    {"name": "plane", "url": "https://cdn-icons-png.flaticon.com/512/3096/3096034.png"},
    {"name": "ship", "url": "https://cdn-icons-png.flaticon.com/512/3096/3096046.png"},
    
    # TEMPAT (Places) - 7 gambar
    {"name": "home", "url": "https://cdn-icons-png.flaticon.com/512/1946/1946488.png"},
    {"name": "office", "url": "https://cdn-icons-png.flaticon.com/512/2933/2933248.png"},
    {"name": "restaurant", "url": "https://cdn-icons-png.flaticon.com/512/1046/1046783.png"},
    {"name": "library", "url": "https://cdn-icons-png.flaticon.com/512/1995/1995590.png"},
    {"name": "bank", "url": "https://cdn-icons-png.flaticon.com/512/3063/3063425.png"},
    {"name": "park", "url": "https://cdn-icons-png.flaticon.com/512/2991/2991290.png"},
    {"name": "station", "url": "https://cdn-icons-png.flaticon.com/512/3096/3096026.png"},
    
    # ORANG (People) - 8 gambar
    {"name": "me", "url": "https://cdn-icons-png.flaticon.com/512/3135/3135715.png"},
    {"name": "you", "url": "https://cdn-icons-png.flaticon.com/512/3135/3135715.png"},
    {"name": "him", "url": "https://cdn-icons-png.flaticon.com/512/3135/3135715.png"},
    {"name": "her", "url": "https://cdn-icons-png.flaticon.com/512/3135/3135715.png"},
    {"name": "mother", "url": "https://cdn-icons-png.flaticon.com/512/3135/3135768.png"},
    {"name": "father", "url": "https://cdn-icons-png.flaticon.com/512/3135/3135765.png"},
    {"name": "teacher", "url": "https://cdn-icons-png.flaticon.com/512/1995/1995575.png"},
    {"name": "student", "url": "https://cdn-icons-png.flaticon.com/512/1995/1995580.png"},
    
    # KATA SIFAT (Adjectives) - 10 gambar
    {"name": "big", "url": "https://cdn-icons-png.flaticon.com/512/3274/3274596.png"},
    {"name": "small", "url": "https://cdn-icons-png.flaticon.com/512/3274/3274606.png"},
    {"name": "many", "url": "https://cdn-icons-png.flaticon.com/512/3274/3274590.png"},
    {"name": "few", "url": "https://cdn-icons-png.flaticon.com/512/3274/3274592.png"},
    {"name": "fast", "url": "https://cdn-icons-png.flaticon.com/512/3274/3274608.png"},
    {"name": "slow", "url": "https://cdn-icons-png.flaticon.com/512/3274/3274604.png"},
    {"name": "tall", "url": "https://cdn-icons-png.flaticon.com/512/3135/3135710.png"},
    {"name": "short", "url": "https://cdn-icons-png.flaticon.com/512/3135/3135722.png"},
    {"name": "beautiful", "url": "https://cdn-icons-png.flaticon.com/512/3274/3274602.png"},
    {"name": "smart", "url": "https://cdn-icons-png.flaticon.com/512/3274/3274600.png"},
    
    # LAIN-LAIN - 7 gambar
    {"name": "happy", "url": "https://cdn-icons-png.flaticon.com/512/3274/3274598.png"},
    {"name": "sad", "url": "https://cdn-icons-png.flaticon.com/512/3274/3274607.png"},
    {"name": "angry", "url": "https://cdn-icons-png.flaticon.com/512/3274/3274609.png"},
    {"name": "tired", "url": "https://cdn-icons-png.flaticon.com/512/3274/3274605.png"},
    {"name": "hot", "url": "https://cdn-icons-png.flaticon.com/512/3274/3274603.png"},
    {"name": "cold", "url": "https://cdn-icons-png.flaticon.com/512/3274/3274601.png"},
    {"name": "rain", "url": "https://cdn-icons-png.flaticon.com/512/2737/2737915.png"},
]

def download_images():
    print(f"📁 Menyimpan ke: {OUTPUT_DIR.absolute()}")
    print(f"📥 Target: {len(IMAGES)} gambar\n")
    
    success = 0
    failed = 0
    
    for i, img in enumerate(IMAGES, 1):
        try:
            response = requests.get(img["url"], headers=headers, timeout=10)
            if response.status_code == 200:
                file_path = OUTPUT_DIR / f"{img['name']}.png"
                with open(file_path, "wb") as f:
                    f.write(response.content)
                print(f"✅ [{i}/{len(IMAGES)}] {img['name']}.png")
                success += 1
            else:
                print(f"❌ [{i}/{len(IMAGES)}] {img['name']} (HTTP {response.status_code})")
                failed += 1
            time.sleep(0.5)  # Jeda biar tidak kena blokir
        except Exception as e:
            print(f"❌ [{i}/{len(IMAGES)}] {img['name']} - {e}")
            failed += 1
    
    print(f"\n" + "="*50)
    print(f"📊 HASIL DOWNLOAD:")
    print(f"   ✅ Berhasil: {success} gambar")
    print(f"   ❌ Gagal: {failed} gambar")
    print(f"   📁 Lokasi: {OUTPUT_DIR.absolute()}")
    print("="*50)

if __name__ == "__main__":
    download_images()