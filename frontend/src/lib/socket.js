import { io } from 'socket.io-client';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000/api';
const SOCKET_URL = API_BASE_URL.replace('/api', '');

let socket = null;

export const getSocket = (role = 'candidate') => {
  if (socket) return socket;

  socket = io(SOCKET_URL, {
    autoConnect: false,
    withCredentials: true,
    reconnection: true,
    reconnectionDelay: 1000,
    reconnectionDelayMax: 5000,
    randomizationFactor: 0.5,
    auth: {
      role
    }
  });

  return socket;
};

export const connectSocket = (role = 'candidate', token = null) => {
  const s = getSocket(role);
  if (token) {
    s.auth = { ...s.auth, token };
  }
  if (!s.connected) {
    s.connect();
  }
  return s;
};

export const disconnectSocket = () => {
  if (socket) {
    socket.disconnect();
    socket = null;
  }
};
