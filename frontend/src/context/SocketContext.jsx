/**
 * SocketContext
 * Manages Socket.io connection for real-time proctoring
 */

import React, { createContext, useContext, useEffect, useState, useRef } from 'react';
import { io } from 'socket.io-client';
import { useAuth } from './AuthContext';

const SocketContext = createContext();

export const useSocket = () => {
  const context = useContext(SocketContext);
  if (!context) {
    throw new Error('useSocket must be used within SocketProvider');
  }
  return context;
};

export const SocketProvider = ({ children }) => {
  const { isAuthenticated } = useAuth();
  const [socket, setSocket] = useState(null);
  const [connected, setConnected] = useState(false);
  const socketRef = useRef(null);

  useEffect(() => {
    // Read token directly from localStorage — AuthContext does not expose token in its value
    const token = localStorage.getItem('accessToken');
    if (!token) return;

    // Initialize socket connection
    const newSocket = io(import.meta.env.VITE_SOCKET_URL || 'http://localhost:5000', {
      auth: {
        token: token,  // JWT sent to backend middleware for authentication
      },
      transports: ['websocket', 'polling'],
    });

    socketRef.current = newSocket;

    // Connection handlers
    newSocket.on('connect', () => {
      console.log('✅ Socket connected:', newSocket.id);
      setConnected(true);
    });

    newSocket.on('disconnect', () => {
      console.log('❌ Socket disconnected');
      setConnected(false);
    });

    newSocket.on('error', (error) => {
      console.error('Socket error:', error);
    });

    setSocket(newSocket);

    // Cleanup on unmount
    return () => {
      newSocket.close();
    };
  }, [isAuthenticated]);

  /**
   * Join test room (for recruiters)
   */
  const joinTestRoom = (testId) => {
    if (socket && connected) {
      socket.emit('join_test_room', testId);
      console.log(`Joined test room: ${testId}`);
    }
  };

  /**
   * Leave test room
   */
  const leaveTestRoom = (testId) => {
    if (socket && connected) {
      socket.emit('leave_test_room', testId);
      console.log(`Left test room: ${testId}`);
    }
  };

  /**
   * Emit proctoring event
   */
  const emitProctoringEvent = (eventData) => {
    if (socket && connected) {
      socket.emit('proctoring_event', eventData);
    }
  };

  /**
   * Send heartbeat
   */
  const sendHeartbeat = (testId) => {
    if (socket && connected) {
      socket.emit('heartbeat', { testId });
    }
  };

  /**
   * Notify snapshot captured
   */
  const notifySnapshotCaptured = (testId, snapshotUrl) => {
    if (socket && connected) {
      socket.emit('snapshot_captured', { testId, snapshotUrl });
    }
  };

  /**
   * Listen for event
   */
  const on = (eventName, callback) => {
    if (socket) {
      socket.on(eventName, callback);
    }
  };

  /**
   * Remove event listener
   */
  const off = (eventName, callback) => {
    if (socket) {
      socket.off(eventName, callback);
    }
  };

  const value = {
    socket,
    connected,
    joinTestRoom,
    leaveTestRoom,
    emitProctoringEvent,
    sendHeartbeat,
    notifySnapshotCaptured,
    on,
    off,
  };

  return <SocketContext.Provider value={value}>{children}</SocketContext.Provider>;
};

export default SocketContext;