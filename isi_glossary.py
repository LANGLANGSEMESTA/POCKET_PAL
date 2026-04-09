from postgrest import SyncPostgrestClient
from pypinyin import pinyin, Style

# 1. Pastikan URL hanya sampai .co (tanpa slash di ujung)
URL = "https://fcptvhbgrvnopcvcvrwm.supabase.co" 
KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImZjcHR2aGJncnZub3BjdmN2cndtIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc3Mzc4NzQ0NCwiZXhwIjoyMDg5MzYzNDQ0fQ.b-H6QY-mZo2jDpqC7ddx-1DWea7RwZlcXMio-R74weU"

client = SyncPostgrestClient(f"{URL}/rest/v1", headers={
    "apikey": KEY, 
    "Authorization": f"Bearer {KEY}",
    "Content-Type": "application/json"
})

def get_pinyin(hans):
    # Pastikan pinyin rapi tanpa spasi berlebih
    res = pinyin(hans, style=Style.TONE)
    return " ".join([item[0] for item in res])

data_input = [
    {"zh": "函数", "en": "Function", "sub": "Mathematics"},
    {"zh": "加速度", "en": "Acceleration", "sub": "Physics"},
    {"zh": "氧化", "en": "Oxidation", "sub": "Chemistry"},
]

to_upload = []
for item in data_input:
    to_upload.append({
        "term_zh": item["zh"],
        "term_py": get_pinyin(item["zh"]),
        "term_en": item["en drift"], # Cek apakah kolom kamu 'term_en' atau 'english'
        "subject": item["sub"]
    })

try:
    # Cek nama tabel: 'technical_glossary' harus sama dengan di SQL
    res = client.table("technical_glossary").insert(to_upload).execute()
    print("🚀 Berhasil upload!")
except Exception as e:
    print(f"❌ Error: {e}")