import anthropic
import json
import random
import os
from dotenv import load_dotenv
from datetime import datetime

load_dotenv("C:/konten/.env")
client = anthropic.Anthropic(api_key=os.getenv("CLAUDE_API_KEY"))

# ============================================
# DATABASE ANGLE & KONTEKS
# ============================================

ANGLES = [
    "menyerap air 3x lebih cepat dari keset biasa",
    "anti slip, aman untuk lansia dan anak-anak",
    "bahan premium tahan bertahun-tahun",
    "desain elegan cocok semua interior rumah",
    "mudah dicuci, cepat kering dalam 1 jam",
    "anti bakteri, higienis untuk keluarga",
    "ukuran jumbo, cover area pintu lebih luas",
    "tidak berbau meski sering basah",
    "hemat karena tidak perlu ganti sering",
    "cocok untuk musim hujan",
    "permukaan scrubbing bersihkan sol sepatu otomatis",
    "warna tidak pudar meski dicuci berkali-kali",
]

EMOSI_TARGET = [
    "ibu rumah tangga yang frustasi lantai selalu kotor",
    "pasangan muda yang baru pindah rumah",
    "orang yang peduli kebersihan dan higienitas",
    "pemilik rumah yang sering ada tamu",
    "keluarga dengan anak kecil yang sering main di lantai",
    "orang yang baru renovasi rumah",
    "penghuni kost yang baru mandiri",
    "pemilik toko atau warung",
    "orang yang tinggal di area sering hujan",
    "keluarga yang punya hewan peliharaan",
    "pasangan yang baru menikah",
    "orang tua yang khawatir kebersihan anak",
]

CTA_STYLES = [
    "urgensi stok terbatas",
    "promo hari ini saja",
    "gratis ongkir hari ini",
    "beli 2 gratis 1",
    "garansi uang kembali",
    "testimoni pelanggan puas",
]

# Deskripsi scene per folder — Claude pakai ini untuk generate narasi
SCENE_DESCRIPTIONS = {
    "opening": [
        "seseorang masuk rumah dengan sepatu kotor, lantai jadi kotor",
        "air hujan menetes dari payung, lantai basah dan licin",
        "anak kecil berlarian masuk rumah dengan kaki kotor",
        "tamu datang, sol sepatu kotor mengotori lantai",
        "ibu frustasi mengepel lantai yang kotor lagi",
    ],
    "demo": [
        "air ditumpahkan ke keset, langsung terserap sempurna",
        "sepatu kotor berjalan di keset, sol jadi bersih seketika",
        "close-up tekstur keset premium yang kokoh dan tebal",
        "tangan menekan keset basah, tidak ada air yang keluar",
        "perbandingan keset biasa vs keset Invicta saat terkena air",
    ],
    "result": [
        "lantai tetap bersih dan kering setelah dipakai seharian",
        "keluarga nyaman masuk rumah tanpa khawatir lantai kotor",
        "ibu tersenyum melihat lantai bersih tanpa perlu pel",
        "rumah bersih rapi, tamu terkesan saat berkunjung",
        "anak bermain di lantai dengan aman dan bersih",
    ]
}

def get_random_scenes():
    """Ambil 1 scene description dari setiap folder secara random"""
    return {
        "opening": random.choice(SCENE_DESCRIPTIONS["opening"]),
        "demo": random.choice(SCENE_DESCRIPTIONS["demo"]),
        "result": random.choice(SCENE_DESCRIPTIONS["result"]),
    }

def generate_daily_content():
    angle = random.choice(ANGLES)
    emosi = random.choice(EMOSI_TARGET)
    cta = random.choice(CTA_STYLES)
    scenes = get_random_scenes()
    tanggal = datetime.now().strftime("%d %B %Y")

    prompt = f"""Kamu adalah creative director iklan TikTok Indonesia terbaik.

Hari ini: {tanggal}

Buat konten iklan TikTok untuk KESET KAKI INVICTA.

PARAMETER:
- Angle produk: {angle}
- Target: {emosi}
- CTA: {cta}

VIDEO terdiri dari 3 clip yang sudah ada di library:
- Clip OPENING: {scenes['opening']}
- Clip DEMO: {scenes['demo']}
- Clip RESULT: {scenes['result']}

Buat konten yang menyambungkan 3 scene ini menjadi 1 cerita yang mengalir.

Output HANYA JSON murni:

{{
  "angle": "{angle}",
  "target": "{emosi}",
  "hook": "kalimat pembuka 10 kata untuk teks overlay clip opening, stop scroll",
  "narasi": "voice-over natural 12-15 detik yang menyambungkan 3 scene: opening → demo → result. Bahasa gaul Indonesia, tidak hard selling",
  "teks_overlay": {{
    "opening": "teks overlay clip 1, max 5 kata, impactful",
    "demo": "teks overlay clip 2, max 5 kata, highlight keunggulan",
    "result": "teks overlay clip 3, max 5 kata, emotional payoff"
  }},
  "kling_image_prompts": {{
    "opening": "detailed realistic image prompt untuk scene opening jika perlu generate clip baru, Bahasa Inggris, 40-50 kata",
    "demo": "detailed realistic image prompt untuk scene demo jika perlu generate clip baru, Bahasa Inggris, 40-50 kata",
    "result": "detailed realistic image prompt untuk scene result jika perlu generate clip baru, Bahasa Inggris, 40-50 kata"
  }},
  "kling_video_prompts": {{
    "opening": "animate prompt untuk clip opening, describe movement, camera, mood, Bahasa Inggris, 40-50 kata",
    "demo": "animate prompt untuk clip demo, describe product in action, Bahasa Inggris, 40-50 kata",
    "result": "animate prompt untuk clip result, satisfying ending, Bahasa Inggris, 40-50 kata"
  }},
  "caption": "caption TikTok/IG dengan emoji, storytelling singkat, CTA jelas, max 150 kata",
  "hashtag": ["tag1","tag2","tag3","tag4","tag5","tag6","tag7","tag8","tag9","tag10","tag11","tag12","tag13","tag14","tag15"],
  "cta": "{cta}",
  "scenes_used": {{
    "opening": "{scenes['opening']}",
    "demo": "{scenes['demo']}",
    "result": "{scenes['result']}"
  }}
}}"""

    message = client.messages.create(
        model="claude-sonnet-4-20250514",
        max_tokens=2500,
        messages=[{"role": "user", "content": prompt}]
    )

    raw = message.content[0].text.strip()
    if raw.startswith("```"):
        raw = raw.split("```")[1]
        if raw.startswith("json"):
            raw = raw[4:]
    raw = raw.strip()

    return json.loads(raw)

def print_hasil(content):
    print("\n" + "="*60)
    print("✅ KONTEN HARI INI SIAP!")
    print("="*60)
    print(f"\n📐 ANGLE   : {content['angle']}")
    print(f"🎯 TARGET  : {content['target']}")
    print(f"🎣 HOOK    : {content['hook']}")
    print(f"\n🎙️  NARASI  :\n{content['narasi']}")
    
    print("\n" + "="*60)
    print("📝 TEKS OVERLAY PER CLIP:")
    print("="*60)
    print(f"  Clip 1 (Opening) : {content['teks_overlay']['opening']}")
    print(f"  Clip 2 (Demo)    : {content['teks_overlay']['demo']}")
    print(f"  Clip 3 (Result)  : {content['teks_overlay']['result']}")

    print("\n" + "="*60)
    print("🎬 KALAU PERLU GENERATE CLIP BARU DI KLING:")
    print("="*60)
    for folder in ["opening", "demo", "result"]:
        print(f"\n📸 IMAGE PROMPT ({folder.upper()}):")
        print(f"   {content['kling_image_prompts'][folder]}")
        print(f"🎥 VIDEO PROMPT ({folder.upper()}):")
        print(f"   {content['kling_video_prompts'][folder]}")

    print("\n" + "="*60)
    print("📱 CAPTION & HASHTAG:")
    print("="*60)
    print(f"\n{content['caption']}")
    print(f"\n{' '.join(content['hashtag'])}")

if __name__ == "__main__":
    print("🎬 Generating konten harian KESET INVICTA...")
    content = generate_daily_content()
    print_hasil(content)

    timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
    filename = f"C:/konten/script_{timestamp}.json"

    with open(filename, "w", encoding="utf-8") as f:
        json.dump(content, f, ensure_ascii=False, indent=2)

    with open("C:/konten/script_hari_ini.json", "w", encoding="utf-8") as f:
        json.dump(content, f, ensure_ascii=False, indent=2)

    print(f"\n💾 Disimpan ke: {filename}")