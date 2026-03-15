import React, { useEffect, useRef } from 'react';
import { useVoiceChat } from './hooks/useVoiceChat';
import { Mic, MicOff, Activity } from 'lucide-react';

function App() {
  const { messages, isConnected, isRecording, isAiSpeaking, toggleRecording } = useVoiceChat();
  const chatRef = useRef(null);

  useEffect(() => {
    if (chatRef.current) {
      chatRef.current.scrollTop = chatRef.current.scrollHeight;
    }
  }, [messages]);

  let statusText = "Ready";
  let statusClass = "";
  if (!isConnected) {
    statusText = "Disconnected";
    statusClass = "disconnected";
  } else if (isRecording) {
    statusText = "Listening...";
    statusClass = "listening";
  } else if (isAiSpeaking) {
    statusText = "AI Speaking...";
    statusClass = "speaking";
  } else {
    statusText = "Connected";
    statusClass = "connected";
  }

  return (
    <div className="app-container">
      <div className="orb orb-1"></div>
      <div className="orb orb-2"></div>
      
      <header className="header">
        <h1>Voice AI System</h1>
        <div className="status-indicator">
          <span>{statusText}</span>
          <div className={`dot ${statusClass}`}></div>
        </div>
      </header>

      <div className="chat-area" ref={chatRef}>
        {messages.length === 0 && (
          <div style={{ margin: 'auto', textAlign: 'center', color: 'var(--text-muted)' }}>
            <Activity size={48} style={{ opacity: 0.2, marginBottom: 16 }} />
            <p>Tap the microphone to start a conversation.</p>
          </div>
        )}
        {messages.map((msg, idx) => (
          <div key={idx} className={`message ${msg.role}`}>
            {msg.text}
          </div>
        ))}
      </div>

      <div className="controls">
        <button 
          className={`mic-button ${isRecording ? 'recording' : ''}`}
          onClick={toggleRecording}
          disabled={!isConnected}
        >
          {isRecording && <div className="ripple"></div>}
          {isRecording ? <MicOff size={32} /> : <Mic size={32} />}
        </button>
      </div>
    </div>
  );
}

export default App;
