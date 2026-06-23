import { useEffect, useRef, useCallback } from 'react';
import { io } from 'socket.io-client';

let socketInstance = null;

export const useSocket = (token) => {
  const socketRef = useRef(null);

  useEffect(() => {
    if (!socketInstance) {
      socketInstance = io(window.location.origin, {
        auth: { token },
        transports: ['websocket', 'polling'],
        reconnectionAttempts: 5,
        reconnectionDelay: 1000,
      });
    }
    socketRef.current = socketInstance;

    return () => {};
  }, [token]);

  const joinAuction = useCallback((auctionId) => {
    socketRef.current?.emit('join:auction', auctionId);
  }, []);

  const leaveAuction = useCallback((auctionId) => {
    socketRef.current?.emit('leave:auction', auctionId);
  }, []);

  const on = useCallback((event, handler) => {
    socketRef.current?.on(event, handler);
    return () => socketRef.current?.off(event, handler);
  }, []);

  return { socket: socketRef.current, joinAuction, leaveAuction, on };
};
