export class AudioRecorder {
  constructor(onDataAvailable, onSilence) {
    this.onDataAvailable = onDataAvailable;
    this.onSilence = onSilence;
    this.mediaRecorder = null;
    this.stream = null;
    this.audioContext = null;
    this.analyser = null;
    this.silenceTimer = null;
    this.isRecording = false;
    this.silenceDelay = 1500;
    this.minVolume = 10;
  }

  async start() {
    try {
      this.stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      this.mediaRecorder = new MediaRecorder(this.stream, { mimeType: 'audio/webm;codecs=opus' });
      
      this._setupSilenceDetection();

      this.mediaRecorder.ondataavailable = async (e) => {
        if (e.data.size > 0 && this.isRecording) {
          const reader = new FileReader();
          reader.onloadend = () => {
            const base64 = reader.result.split(',')[1];
            this.onDataAvailable(base64);
          };
          reader.readAsDataURL(e.data);
        }
      };

      this.mediaRecorder.start(250);
      this.isRecording = true;
    } catch (err) {
      console.error("Microphone access denied:", err);
    }
  }

  _setupSilenceDetection() {
    this.audioContext = new (window.AudioContext || window.webkitAudioContext)();
    const source = this.audioContext.createMediaStreamSource(this.stream);
    this.analyser = this.audioContext.createAnalyser();
    this.analyser.fftSize = 256;
    source.connect(this.analyser);
    
    const bufferLength = this.analyser.frequencyBinCount;
    const dataArray = new Uint8Array(bufferLength);
    
    const checkSilence = () => {
      if (!this.isRecording) return;
      
      this.analyser.getByteFrequencyData(dataArray);
      let sum = 0;
      for (let i = 0; i < bufferLength; i++) {
        sum += dataArray[i];
      }
      const avg = sum / bufferLength;
      
      if (avg > this.minVolume) {
        if (this.silenceTimer) {
          clearTimeout(this.silenceTimer);
          this.silenceTimer = null;
        }
      } else {
        if (!this.silenceTimer) {
          this.silenceTimer = setTimeout(() => {
            if (this.isRecording) {
              this.onSilence();
            }
          }, this.silenceDelay);
        }
      }
      
      requestAnimationFrame(checkSilence);
    };
    checkSilence();
  }

  stop() {
    this.isRecording = false;
    if (this.mediaRecorder && this.mediaRecorder.state !== "inactive") {
      this.mediaRecorder.stop();
    }
    if (this.stream) {
      this.stream.getTracks().forEach(track => track.stop());
    }
    if (this.audioContext && this.audioContext.state !== "closed") {
      this.audioContext.close();
    }
    if (this.silenceTimer) {
      clearTimeout(this.silenceTimer);
    }
  }
}
