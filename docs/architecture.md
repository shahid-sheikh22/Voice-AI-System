# Voice AI Architecture

## Overview
This document details the system architecture of the Real-Time Voice System. The system supports full-duplex communication via WebSockets.

## Diagram
```text
Browser                           WebSocket Gateway (FastAPI)
  |                                     |
  | ---(1) Audio Chunks (Base64)------> |
  |                                     | ---> Buffer Audio
  | ---(2) Speech End Event ----------> |
  |                                     | ---> STT (Mock for testing)
  |                                     |        |
  |                                     |        v Text
  |                                     | ---> LLM (OpenAI GPT-3.5-turbo)
  |                                     |        |
  |                                     |        v Stream Tokens ---> Detect Sentences
  |                                     | ---> TTS (gTTS)
  | <---(3) Audio Response (MP3)------- |
  |                                     |
```

## Interruption Logic
When the user speaks during AI playback:
1. The frontend's `AnalyserNode` detects volume above the threshold.
2. The frontend clears the `AudioPlayer` queue and stops the active node.
3. The frontend sends an `{"type": "interrupt"}` message.
4. The backend's `VoicePipeline` receives the interrupt, clears the audio buffer, and uses `Task.cancel()` on the active LLM generator and all pending TTS tasks.

## Voice Pipeline
The core logic resides in `backend/app/voice_pipeline.py`. It uses Python's `asyncio` to handle STT, LLM streaming, and TTS concurrently.
