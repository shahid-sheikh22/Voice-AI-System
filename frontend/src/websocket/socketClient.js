class SocketClient {
  constructor(url) {
    this.url = url;
    this.socket = null;
    this.onMessage = null;
    this.onConnect = null;
    this.onDisconnect = null;
  }

  connect() {
    this.socket = new WebSocket(this.url);
    this.socket.onopen = () => {
      console.log('WebSocket connected');
      if (this.onConnect) this.onConnect();
    };
    this.socket.onclose = () => {
      console.log('WebSocket disconnected');
      if (this.onDisconnect) this.onDisconnect();
      setTimeout(() => this.connect(), 3000);
    };
    this.socket.onmessage = (event) => {
      if (this.onMessage) {
        const data = JSON.parse(event.data);
        this.onMessage(data);
      }
    };
  }

  send(data) {
    if (this.socket && this.socket.readyState === WebSocket.OPEN) {
      this.socket.send(JSON.stringify(data));
    }
  }

  disconnect() {
    if (this.socket) {
      this.socket.close();
    }
  }
}

export const socketClient = new SocketClient('ws://localhost:8000/ws');
