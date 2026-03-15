import { useState, useEffect, useRef } from 'react';
import { socketClient } from '../websocket/socketClient';
import { AudioRecorder } from '../utils/audioRecorder';
import { AudioPlayer } from '../utils/audioPlayer';

export function useVoiceChat() {
  const [messages, setMessages] = useState([]);
  const [isConnected, setIsConnected] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [isAiSpeaking, setIsAiSpeaking] = useState(false);
  
  const recorderRef = useRef(null);
  const playerRef = useRef(new AudioPlayer());

  useEffect(() => {
    socketClient.onConnect = () => setIsConnected(true);
    socketClient.onDisconnect = () => setIsConnected(false);
    
    socketClient.onMessage = (msg) => {
      if (msg.type === 'transcript') {
        setMessages(prev => [...prev, { text: msg.text, role: msg.role }]);
      } else if (msg.type === 'audio_response') {
        setMessages(prev => [...prev, { text: msg.text, role: 'assistant' }]);
        playerRef.current.playChunk(msg.data);
        setIsAiSpeaking(true);
      } else if (msg.type === 'ai_response_complete') {
        // Complete
      }
    };

    socketClient.connect();

    const interval = setInterval(() => {
        if (playerRef.current && !playerRef.current.isPlaying && isAiSpeaking) {
            setIsAiSpeaking(false);
        }
    }, 500);

    return () => {
      clearInterval(interval);
      socketClient.disconnect();
      if (recorderRef.current) recorderRef.current.stop();
      playerRef.current.stop();
    };
  }, [isAiSpeaking]);

  const handleInterrupt = () => {
    playerRef.current.stop();
    setIsAiSpeaking(false);
    socketClient.send({ type: 'interrupt' });
  };

  const startRecording = async () => {
    if (isAiSpeaking) {
      handleInterrupt();
    }
    
    setIsRecording(true);
    recorderRef.current = new AudioRecorder(
      (base64Data) => {
        socketClient.send({ type: 'audio', data: base64Data });
      },
      () => {
        stopRecording();
      }
    );
    await recorderRef.current.start();
  };

  const stopRecording = () => {
    if (recorderRef.current) {
      recorderRef.current.stop();
      socketClient.send({ type: 'speech_end' });
      setIsRecording(false);
    }
  };

  const toggleRecording = () => {
    if (isRecording) {
      stopRecording();
    } else {
      startRecording();
    }
  };

  return {
    messages,
    isConnected,
    isRecording,
    isAiSpeaking,
    toggleRecording
  };
}
