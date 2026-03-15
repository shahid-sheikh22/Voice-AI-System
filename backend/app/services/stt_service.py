class STTService:
    def __init__(self):
        pass

    async def transcribe(self, audio_data: bytes) -> str:
        # Mock STT for testing
        return "Hello, how can I help you?"
