import os
import time
import subprocess
from pathlib import Path
from watchdog.observers import Observer
from watchdog.events import FileSystemEventHandler

# Folder paths
INBOX = Path("C:/konten/inbox")
PROCESSED = Path("C:/konten/processed")
OUTPUT = Path("C:/konten/output")
ASSETS = Path("C:/konten/assets")
LOGO = ASSETS / "logo.png"
MUSIK = ASSETS / "musik.mp3"

CLIPS_NEEDED = 3  # Jumlah clip untuk 1 video

def get_clips():
    return sorted(INBOX.glob("*.mp4"))

def process_video():
    clips = get_clips()
    if len(clips) < CLIPS_NEEDED:
        print(f"Clips di inbox: {len(clips)}/{CLIPS_NEEDED} — menunggu...")
        return

    print(f"✅ {CLIPS_NEEDED} clip ditemukan! Mulai proses...")
    
    # Ambil 3 clip pertama
    selected = clips[:CLIPS_NEEDED]
    
    # Buat nama output
    timestamp = int(time.time())
    output_file = OUTPUT / f"video_{timestamp}.mp4"
    temp_concat = OUTPUT / f"temp_{timestamp}.mp4"
    
    # Step 1: Gabung 3 clip jadi 1
    concat_list = OUTPUT / f"list_{timestamp}.txt"
    with open(concat_list, "w") as f:
        for clip in selected:
            f.write(f"file '{clip.absolute()}'\n")
    
    subprocess.run([
        "ffmpeg", "-f", "concat", "-safe", "0",
        "-i", str(concat_list),
        "-c", "copy", str(temp_concat), "-y"
    ], check=True)
    
    # Step 2: Overlay logo (nutup watermark Kling)
    if LOGO.exists():
        subprocess.run([
            "ffmpeg", "-i", str(temp_concat),
            "-i", str(LOGO),
            "-filter_complex", "overlay=W-w-20:H-h-20",
            "-c:a", "copy", str(output_file), "-y"
        ], check=True)
        temp_concat.unlink()
    else:
        temp_concat.rename(output_file)
    
    # Step 3: Pindah clip ke processed
    for clip in selected:
        clip.rename(PROCESSED / clip.name)
    concat_list.unlink()
    
    print(f"🎬 Video selesai: {output_file}")

class ClipHandler(FileSystemEventHandler):
    def on_created(self, event):
        if event.src_path.endswith(".mp4"):
            time.sleep(2)  # Tunggu file selesai copy
            process_video()

if __name__ == "__main__":
    print("🚀 Script berjalan — menunggu clip di C:/konten/inbox/")
    print(f"   Butuh {CLIPS_NEEDED} clip untuk generate 1 video")
    
    # Cek kalau sudah ada clip pas script dijalankan
    process_video()
    
    # Monitor folder inbox
    observer = Observer()
    observer.schedule(ClipHandler(), str(INBOX), recursive=False)
    observer.start()
    
    try:
        while True:
            time.sleep(1)
    except KeyboardInterrupt:
        observer.stop()
    observer.join()