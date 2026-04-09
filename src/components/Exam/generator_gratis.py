from gradio_client import Client

# Kita pakai server gratisan yang menjalankan model video China (Wan 2.1)
client = Client("Wan-Video/Wan2.1-T2V-1.3B")

def buat_video_gratis(prompt):
    print(f"🎬 Sedang merender video gratis untuk: {prompt}")
    try:
        result = client.predict(
            prompt=prompt,
            guide_scale=6,
            sampling_steps=25,
            api_name="/generate_video"
        )
        # Hasilnya adalah path ke file video .mp4 di laptop Anda
        print(f"✅ Video selesai! Disimpan di: {result}")
    except Exception as e:
        print(f"❌ Waduh, server gratisan lagi penuh. Coba lagi bentar ya. Error: {e}")

if __name__ == "__main__":
    # Coba prompt cinematic untuk CSCA Gateway
    prompt_test = "Cinematic slow motion, high school student studying with AI on a laptop, futuristic classroom, 8k"
    buat_video_gratis(prompt_test)