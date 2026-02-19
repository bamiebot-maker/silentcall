import { useEffect, useRef, useState, useCallback } from 'react';

const ICE_SERVERS = {
    iceServers: [
        { urls: 'stun:stun.l.google.com:19302' },
        { urls: 'stun:stun1.l.google.com:19302' }
    ]
};

export function useWebRTC(socket, role) {
    const peerConnectionRef = useRef(null);
    const localStreamRef = useRef(null);
    const remoteAudioRef = useRef(null);
    const senderRef = useRef(null);
    const [connectionState, setConnectionState] = useState('new');
    const [isMuted, setIsMuted] = useState(false);

    // Create a silent audio track as placeholder for User B
    const createSilentTrack = useCallback(() => {
        const ctx = new AudioContext();
        const oscillator = ctx.createOscillator();
        const dst = ctx.createMediaStreamDestination();
        oscillator.connect(dst);
        oscillator.start();
        // Create a gain node to mute it
        const gainNode = ctx.createGain();
        gainNode.gain.value = 0;
        oscillator.disconnect();
        oscillator.connect(gainNode);
        gainNode.connect(dst);
        const track = dst.stream.getAudioTracks()[0];
        return { track, stream: dst.stream, ctx };
    }, []);

    // Initialize the peer connection
    const initPeerConnection = useCallback(() => {
        if (peerConnectionRef.current) {
            peerConnectionRef.current.close();
        }

        const pc = new RTCPeerConnection(ICE_SERVERS);
        peerConnectionRef.current = pc;

        pc.onicecandidate = (event) => {
            if (event.candidate && socket.current) {
                socket.current.emit('ice-candidate', { candidate: event.candidate });
            }
        };

        pc.onconnectionstatechange = () => {
            console.log('[WebRTC] Connection state:', pc.connectionState);
            setConnectionState(pc.connectionState);
        };

        pc.ontrack = (event) => {
            console.log('[WebRTC] Remote track received');
            if (remoteAudioRef.current) {
                remoteAudioRef.current.srcObject = event.streams[0];
            }
        };

        return pc;
    }, [socket]);

    // Start the WebRTC connection
    const startConnection = useCallback(async (isInitiator) => {
        const pc = initPeerConnection();

        if (role === 'speaker') {
            // User A: Add microphone
            try {
                const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
                localStreamRef.current = stream;
                stream.getTracks().forEach((track) => {
                    senderRef.current = pc.addTrack(track, stream);
                });
            } catch (err) {
                console.error('[WebRTC] Mic access denied:', err);
            }
        } else {
            // User B: Add silent placeholder
            const { track, stream } = createSilentTrack();
            localStreamRef.current = stream;
            senderRef.current = pc.addTrack(track, stream);
        }

        // Socket event handlers for signaling
        const sock = socket.current;

        sock.on('offer', async ({ offer }) => {
            console.log('[WebRTC] Received offer');
            await pc.setRemoteDescription(new RTCSessionDescription(offer));
            const answer = await pc.createAnswer();
            await pc.setLocalDescription(answer);
            sock.emit('answer', { answer });
        });

        sock.on('answer', async ({ answer }) => {
            console.log('[WebRTC] Received answer');
            await pc.setRemoteDescription(new RTCSessionDescription(answer));
        });

        sock.on('ice-candidate', async ({ candidate }) => {
            try {
                await pc.addIceCandidate(new RTCIceCandidate(candidate));
            } catch (err) {
                console.error('[WebRTC] ICE candidate error:', err);
            }
        });

        if (isInitiator) {
            console.log('[WebRTC] Creating offer...');
            const offer = await pc.createOffer();
            await pc.setLocalDescription(offer);
            sock.emit('offer', { offer });
        }
    }, [role, socket, initPeerConnection, createSilentTrack]);

    // Replace the current audio track (used by User B for TTS injection)
    const replaceTrack = useCallback(async (newTrack) => {
        if (senderRef.current) {
            await senderRef.current.replaceTrack(newTrack);
        }
    }, []);

    // Toggle mute for User A
    const toggleMute = useCallback(() => {
        if (localStreamRef.current) {
            const tracks = localStreamRef.current.getAudioTracks();
            tracks.forEach(track => {
                track.enabled = !track.enabled;
            });
            setIsMuted(!isMuted);
        }
    }, [isMuted]);

    // Clean up on unmount
    useEffect(() => {
        return () => {
            if (localStreamRef.current) {
                localStreamRef.current.getTracks().forEach(t => t.stop());
            }
            if (peerConnectionRef.current) {
                peerConnectionRef.current.close();
            }
        };
    }, []);

    return {
        peerConnection: peerConnectionRef,
        remoteAudioRef,
        connectionState,
        isMuted,
        startConnection,
        replaceTrack,
        toggleMute
    };
}
