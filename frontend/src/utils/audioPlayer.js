export class AudioPlayer {
  constructor() {
    this.audioContext = new (window.AudioContext || window.webkitAudioContext)();
    this.playQueue = [];
    this.isPlaying = false;
    this.currentSource = null;
  }

  async playChunk(base64Audio) {
    try {
      const binaryStr = window.atob(base64Audio);
      const len = binaryStr.length;
      const bytes = new Uint8Array(len);
      for (let i = 0; i < len; i++) {
        bytes[i] = binaryStr.charCodeAt(i);
      }
      
      const audioBuffer = await this.audioContext.decodeAudioData(bytes.buffer);
      this.playQueue.push(audioBuffer);
      if (!this.isPlaying) {
        this.playNext();
      }
    } catch (error) {
      console.error("Error decoding audio chunk:", error);
    }
  }

  playNext() {
    if (this.playQueue.length === 0) {
      this.isPlaying = false;
      return;
    }

    this.isPlaying = true;
    const buffer = this.playQueue.shift();
    this.currentSource = this.audioContext.createBufferSource();
    this.currentSource.buffer = buffer;
    this.currentSource.connect(this.audioContext.destination);
    
    this.currentSource.onended = () => {
      this.playNext();
    };
    
    this.currentSource.start(0);
  }

  stop() {
    this.playQueue = [];
    if (this.currentSource) {
      try {
        this.currentSource.onended = null;
        this.currentSource.stop();
      } catch (e) { }
      this.currentSource = null;
    }
    this.isPlaying = false;
  }
}
