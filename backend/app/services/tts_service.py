from gtts import gTTS
import io

class TTSService:
    async def synthesize(self, text: str) -> bytes:
        try:
            tts = gTTS(text)
            audio_buffer = io.BytesIO()
            tts.write_to_fp(audio_buffer)
            audio_buffer.seek(0)
            return audio_buffer.read()
        except Exception as e:
            print(f"TTS Error: {e}")
            return None
