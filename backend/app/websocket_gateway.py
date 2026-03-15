from fastapi import APIRouter, WebSocket, WebSocketDisconnect
from app.session_manager import SessionManager
import json

router = APIRouter()
session_manager = SessionManager()

@router.websocket("/ws")
async def websocket_endpoint(websocket: WebSocket):
    await websocket.accept()
    session_id = await session_manager.create_session(websocket)
    try:
        while True:
            data = await websocket.receive_text()
            message = json.loads(data)
            await session_manager.handle_message(session_id, message)
    except WebSocketDisconnect:
        await session_manager.remove_session(session_id)
    except Exception as e:
        print(f"WS Error: {e}")
        await session_manager.remove_session(session_id)
