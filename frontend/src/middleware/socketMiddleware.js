// frontend/src/middleware/socketMiddleware.js
import socketService from '../services/socket.service.js';
import { loginSuccess, logout, restoreAuth } from '../features/authSlice.js';

const socketMiddleware = (store) => (next) => (action) => {
  const result = next(action); // reducers first

  if (action.type === loginSuccess.type || action.type === restoreAuth.type) {
    const token = action.payload?.token || store.getState().auth.token;
    const authed = store.getState().auth.isAuthenticated;
    if (authed && token) {
      console.log('[SocketMiddleware] Connecting socket…');
      socketService.connect(token);
    }
  }

  if (action.type === logout.type) {
    console.log('[SocketMiddleware] Disconnecting socket…');
    socketService.disconnect();
  }

  return result;
};

export default socketMiddleware;
