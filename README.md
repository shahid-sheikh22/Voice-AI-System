# Voice AI System

A complete real-time voice conversation system running in the browser with low-latency bidirectional audio communication. It uses FastAPI and WebSockets on the backend, and React with the Web Audio API on the frontend.

## Architecture & Design Decisions
The system is built from scratch without using managed voice platforms like LiveKit or VAPI. It establishes a WebSocket connection between the React frontend and FastAPI backend for continuous audio streaming. 
- **Frontend**: Audio is captured in 250ms chunks via `MediaRecorder` and sent as base64 to the backend. The UI is built to be modern, responsive, and uses smooth CSS animations. The custom `socketClient`, `audioRecorder`, and `audioPlayer` abstractions ensure separation of concerns.
- **Backend**: Manages sessions in `websocket_gateway`. When a user stops speaking (silence detection on the client), the backend buffers the audio, runs mock STT for testing, OpenAI GPT-3.5-turbo for LLM streaming, and gTTS for TTS. 

## Latency Strategy
- Audio chunking (250ms) ensures near real-time ingestion.
- LLM Token streaming: We do not wait for the entire LLM response. The `VoicePipeline` accumulates tokens, detects sentence boundaries (`.`, `?`, `!`), and immediately dispatches sentences to the TTS service concurrently.
- TTS results are streamed back to the client as independent MP3 chunks played sequentially by the `AudioPlayer`.

## Tradeoffs
- STT requires entire segments, so we rely on silence detection to dispatch speech chunks. An improvement would be to use a continuous streaming STT model, but Whisper API requires discrete files.
- `btoa` encoding on the client requires base64 decoding on the server. Binary WebSocket messages could be more efficient, but base64 over JSON makes event routing much simpler and more robust for the required scale.

## Setup Instructions

### Backend
1. `cd backend`
2. `python -m venv .venv`
3. `.venv\Scripts\activate`
4. `pip install -r requirements.txt`
5. Copy `.env.example` to `.env` and add your OpenAI API key (get free $5 credit at https://platform.openai.com/api-keys)
6. Run server: `python -m uvicorn app.main:app --reload` (runs on http://localhost:8000)

### Frontend
1. `cd frontend`
2. `npm install`
3. `npm run dev`
