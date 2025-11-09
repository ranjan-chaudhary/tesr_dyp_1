// frontend/src/services/socket.service.js
import { io } from 'socket.io-client';

class SocketService {
  constructor() {
    this.socket = null;
    this.isConnected = false;
    this.isAuthenticated = false;
    this.reconnectAttempts = 0;
    this.maxReconnectAttempts = 3; // Reduced for faster failure
  }

  getSocketUrl() {
    const explicit = import.meta.env.VITE_SOCKET_URL;
    if (explicit) return explicit;

    let apiBase = import.meta.env.VITE_API_BASE_URL;
    if (!apiBase) return 'http://localhost:4000';

    return apiBase.replace(/\/api\/?$/, '');
  }

  // SIMPLIFIED: Skip token validation during connect - just check if token exists
  async connect(passedToken) {
    // Don't attempt connection if no token
    const token = passedToken || localStorage.getItem('token');
    if (!token) {
      console.log('🔌 No token available - skipping socket connection');
      return null;
    }

    // If already connected, return existing socket
    if (this.socket && this.isConnected) {
      return this.socket;
    }

    const socketUrl = this.getSocketUrl();

    try {
      this.socket = io(socketUrl, {
        auth: { token },
        transports: ['websocket', 'polling'],
        reconnection: true,
        reconnectionAttempts: this.maxReconnectAttempts,
        reconnectionDelay: 1000,
      });

      this.setupEventListeners();
      
      return this.socket;
    } catch (error) {
      console.error('🔌 Socket initialization error:', error);
      return null;
    }
  }

  setupEventListeners() {
    if (!this.socket) return;

    this.socket.on('connect', () => {
      this.isConnected = true;
      this.reconnectAttempts = 0;
      console.log('🔌 Socket connected:', this.socket.id);
    });

    this.socket.on('disconnect', (reason) => {
      this.isConnected = false;
      this.isAuthenticated = false;
      console.log('🔌 Socket disconnected:', reason);
    });

    this.socket.on('connect_error', (error) => {
      this.isConnected = false;
      this.isAuthenticated = false;
      console.error('🔌 Socket connection error:', error.message);
      
      // Handle token expiration gracefully
      if (error.message.includes('expired') || error.message.includes('invalid token')) {
        console.log('🔌 Token expired, will retry with fresh token');
        // Don't disconnect immediately, let the app handle token refresh
      }
    });

    this.socket.on('authenticated', () => {
      this.isAuthenticated = true;
      console.log('🔌 Socket authenticated');
    });

    this.socket.on('unauthorized', (error) => {
      this.isAuthenticated = false;
      console.error('🔌 Socket authentication failed:', error);
      // Don't redirect here - let the application handle auth failures
    });
  }

  // Simple reconnect with token - for after login
  reconnectWithToken(newToken) {
    this.disconnect();
    // Small delay to ensure clean disconnect
    setTimeout(() => {
      this.connect(newToken);
    }, 100);
  }

  getSocket() {
    return this.socket;
  }

  on(event, handler) {
    if (this.socket) this.socket.on(event, handler);
  }

  off(event, handler) {
    if (this.socket) this.socket.off(event, handler);
  }

  emit(event, payload) {
    if (this.socket && this.isConnected) {
      this.socket.emit(event, payload);
    }
  }

  isSocketConnected() {
    return this.isConnected;
  }

  disconnect() {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
      this.isConnected = false;
      this.isAuthenticated = false;
    }
  }
}

export default new SocketService();