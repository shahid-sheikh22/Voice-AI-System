from fastapi import FastAPI
from app.websocket_gateway import router as websocket_router
from fastapi.middleware.cors import CORSMiddleware

app = FastAPI(title="Voice AI System")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(websocket_router)
