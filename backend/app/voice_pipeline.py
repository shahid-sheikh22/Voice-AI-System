import asyncio
from fastapi import WebSocket
from app.services.stt_service import STTService
from app.services.llm_service import LLMService
from app.services.tts_service import TTSService
import base64
import json

class VoicePipeline:
    def __init__(self, websocket: WebSocket):
        self.websocket = websocket
        self.stt = STTService()
        self.llm = LLMService()
        self.tts = TTSService()
        self.audio_buffer = bytearray()
        self.is_processing = False
        self.llm_task = None
        self.tts_tasks = set()
        self.conversation_history = [
            {"role": "system", "content": "You are a helpful AI assistant engaged in a voice conversation. Keep answers concise."}
        ]

    async def process_client_message(self, message: dict):
        msg_type = message.get("type")
        
        if msg_type == "audio":
            # received audio chunk (base64)
            data = base64.b64decode(message["data"])
            self.audio_buffer.extend(data)
            
        elif msg_type == "speech_end":
            if len(self.audio_buffer) > 0 and not self.is_processing:
                await self._process_audio()
                
        elif msg_type == "interrupt":
            await self._handle_interrupt()

    async def _process_audio(self):
        self.is_processing = True
        audio_data = bytes(self.audio_buffer)
        self.audio_buffer = bytearray()
        
        try:
            # 1. Speech to Text
            user_text = self.stt.transcribe(audio_data)
            if not user_text or user_text.strip() == "":
                self.is_processing = False
                return
                
            await self.websocket.send_json({"type": "transcript", "text": user_text, "role": "user"})
            self.conversation_history.append({"role": "user", "content": user_text})
            
            # 2. LLM response streaming
            self.llm_task = asyncio.create_task(self._generate_and_speak_response())
            
        except Exception as e:
            print(f"Error in processing: {e}")
            self.is_processing = False

    async def _generate_and_speak_response(self):
        try:
            buffer = ""
            full_response = ""
            
            async for token in self.llm.generate_response(self.conversation_history):
                buffer += token
                full_response += token
                
                # Sentence boundary detection
                if any(punct in buffer for punct in ['. ', '? ', '! ', '.\n', '?\n', '!\n']):
                    sentence = buffer.strip()
                    if sentence:
                        tts_task = asyncio.create_task(self._process_tts(sentence))
                        self.tts_tasks.add(tts_task)
                        tts_task.add_done_callback(self.tts_tasks.discard)
                        buffer = ""
                        
            # Remaining text
            if buffer.strip():
                tts_task = asyncio.create_task(self._process_tts(buffer.strip()))
                self.tts_tasks.add(tts_task)
                tts_task.add_done_callback(self.tts_tasks.discard)
                
            self.conversation_history.append({"role": "assistant", "content": full_response})
            
            # Wait for remaining TTS tasks if any
            if self.tts_tasks:
                await asyncio.gather(*self.tts_tasks, return_exceptions=True)
                
            await self.websocket.send_json({"type": "ai_response_complete"})
            
        except asyncio.CancelledError:
            print("LLM task cancelled due to interrupt")
        finally:
            self.is_processing = False

    async def _process_tts(self, text: str):
        try:
            audio_data = self.tts.synthesize(text)
            if audio_data:
                await self.websocket.send_json({
                    "type": "audio_response",
                    "data": base64.b64encode(audio_data).decode('utf-8'),
                    "text": text
                })
        except asyncio.CancelledError:
            print("TTS task cancelled")
        except Exception as e:
            print(f"TTS Error in task: {e}")

    async def _handle_interrupt(self):
        print("Interrupt! Cancelling active tasks...")
        self.audio_buffer = bytearray()
        self.is_processing = False
        
        if self.llm_task and not self.llm_task.done():
            self.llm_task.cancel()
            
        for task in list(self.tts_tasks):
            if not task.done():
                task.cancel()
        self.tts_tasks.clear()
        
    async def cleanup(self):
        await self._handle_interrupt()
