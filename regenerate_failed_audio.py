# regenerate_failed_audio.py
import asyncio
import edge_tts
from pathlib import Path

AUDIO_DIR = Path("./hsk_12k_output/audio")
AUDIO_DIR.mkdir(exist_ok=True)

FAILED_ID = "088bdbc4-2349-41cd-9bd2-daaad3109d00"
TEXT = "大家好，今天我们来谈谈环境保护的问题。现在环境污染越来越严重，我们每个人都应该为环保做贡献。"

async def regenerate():
    audio_path = AUDIO_DIR / f"{FAILED_ID}.mp3"
    communicate = edge_tts.Communicate(TEXT, "zh-CN-XiaoxiaoNeural")
    await communicate.save(str(audio_path))
    print(f"✅ Regenerated: {audio_path}")

asyncio.run(regenerate())