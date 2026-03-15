import uuid
from fastapi import WebSocket
from app.voice_pipeline import VoicePipeline

class SessionManager:
    def __init__(self):
        self.sessions = {} # session_id -> VoicePipeline

    async def create_session(self, websocket: WebSocket) -> str:
        session_id = str(uuid.uuid4())
        pipeline = VoicePipeline(websocket)
        self.sessions[session_id] = pipeline
        return session_id

    async def handle_message(self, session_id: str, message: dict):
        if session_id in self.sessions:
            pipeline = self.sessions[session_id]
            await pipeline.process_client_message(message)

    async def remove_session(self, session_id: str):
        if session_id in self.sessions:
            pipeline = self.sessions.pop(session_id)
            await pipeline.cleanup()
