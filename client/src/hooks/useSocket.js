import { useEffect, useRef, useState, useCallback } from 'react';
import { io } from 'socket.io-client';

export function useSocket() {
    const socketRef = useRef(null);
    const [connected, setConnected] = useState(false);

    useEffect(() => {
        const socket = io(window.location.origin, {
            transports: ['websocket', 'polling']
        });

        socket.on('connect', () => {
            console.log('[Socket] Connected:', socket.id);
            setConnected(true);
        });

        socket.on('disconnect', () => {
            console.log('[Socket] Disconnected');
            setConnected(false);
        });

        socketRef.current = socket;

        return () => {
            socket.disconnect();
        };
    }, []);

    const createRoom = useCallback(() => {
        return new Promise((resolve, reject) => {
            if (!socketRef.current) return reject(new Error('Not connected'));
            socketRef.current.emit('create-room', (response) => {
                if (response.success) resolve(response);
                else reject(new Error(response.error));
            });
        });
    }, []);

    const joinRoom = useCallback((roomId) => {
        return new Promise((resolve, reject) => {
            if (!socketRef.current) return reject(new Error('Not connected'));
            socketRef.current.emit('join-room', { roomId }, (response) => {
                if (response.success) resolve(response);
                else reject(new Error(response.error));
            });
        });
    }, []);

    const setRole = useCallback((role) => {
        if (socketRef.current) {
            socketRef.current.emit('set-role', { role });
        }
    }, []);

    return {
        socket: socketRef,
        connected,
        createRoom,
        joinRoom,
        setRole
    };
}
