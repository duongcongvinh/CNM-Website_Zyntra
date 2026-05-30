import io from 'socket.io-client';

const URL = 'http://localhost:5000';
const socket = io(URL, { 
    autoConnect: false,
    reconnection: true,
    reconnectionAttempts: 5,
    reconnectionDelay: 1000
});

export default socket;
