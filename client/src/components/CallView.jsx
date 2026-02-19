import { useEffect, useRef, useState } from 'react';
import { useWebRTC } from '../hooks/useWebRTC.js';
import UserAView from './UserAView.jsx';
import UserBView from './UserBView.jsx';

function CallView({ socket, roomId, role, onLeave }) {
    const {
        remoteAudioRef,
        connectionState,
        isMuted,
        startConnection,
        replaceTrack,
        toggleMute
    } = useWebRTC(socket, role);

    const remoteAudioElRef = useRef(null);
    const [peerJoined, setPeerJoined] = useState(false);
    const [started, setStarted] = useState(false);

    // Set up remote audio element ref
    useEffect(() => {
        remoteAudioRef.current = remoteAudioElRef.current;
    }, [remoteAudioRef]);

    // Listen for peer events
    useEffect(() => {
        const sock = socket.current;
        if (!sock) return;

        const handleUserJoined = () => {
            console.log('[Call] Peer joined');
            setPeerJoined(true);
            // The joiner creates the offer
            if (!started) {
                startConnection(false);
                setStarted(true);
            }
        };

        const handleUserLeft = () => {
            console.log('[Call] Peer left');
            setPeerJoined(false);
        };

        sock.on('user-joined', handleUserJoined);
        sock.on('user-left', handleUserLeft);

        // Also handle incoming offers (for the room creator)
        const handleOffer = () => {
            if (!started) {
                setPeerJoined(true);
            }
        };
        sock.on('offer', handleOffer);

        // If we're the second person joining, start connection as initiator
        // (The server emits 'user-joined' to the FIRST user, so the first user starts)
        // But we also need to be ready if we're the second user
        startConnection(false);
        setStarted(true);

        return () => {
            sock.off('user-joined', handleUserJoined);
            sock.off('user-left', handleUserLeft);
            sock.off('offer', handleOffer);
        };
    }, [socket, startConnection, started]);

    // When peer joins and we were first, we create the offer
    useEffect(() => {
        if (peerJoined && started) {
            // Re-initiate connection as the offerer
        }
    }, [peerJoined, started]);

    const getStatusLabel = () => {
        switch (connectionState) {
            case 'connected': return 'Connected';
            case 'connecting': return 'Connecting...';
            case 'disconnected': return 'Disconnected';
            case 'failed': return 'Connection Failed';
            case 'new': return peerJoined ? 'Establishing...' : 'Waiting for peer...';
            default: return connectionState;
        }
    };

    const getStatusClass = () => {
        if (connectionState === 'connected') return 'connected';
        if (connectionState === 'failed' || connectionState === 'disconnected') return 'disconnected';
        return 'connecting';
    };

    return (
        <div className="call-view">
            {/* Hidden remote audio element */}
            <audio ref={remoteAudioElRef} autoPlay playsInline />

            {/* Call Header */}
            <div className="glass-card call-header">
                <div className="call-room-info">
                    <span className="call-room-id">{roomId}</span>
                    <div className="call-status">
                        <span className={`status-dot ${getStatusClass()}`}></span>
                        <span>{getStatusLabel()}</span>
                    </div>
                </div>
                <div className="call-actions">
                    <button className="btn btn-danger" onClick={onLeave} style={{ padding: '8px 20px', fontSize: '0.8rem' }}>
                        ✕ Leave
                    </button>
                </div>
            </div>

            {/* Main Content */}
            {connectionState === 'connected' || peerJoined ? (
                <div className="glass-card">
                    {role === 'speaker' ? (
                        <UserAView
                            isMuted={isMuted}
                            onToggleMute={toggleMute}
                        />
                    ) : (
                        <UserBView
                            replaceTrack={replaceTrack}
                            connectionState={connectionState}
                        />
                    )}
                </div>
            ) : (
                <div className="glass-card">
                    <div className="waiting-screen">
                        <div className="waiting-icon" style={{ fontSize: '4rem', filter: 'drop-shadow(0 0 20px var(--accent-orange-glow))' }}>📡</div>
                        <h3 style={{ fontSize: '1.5rem', fontWeight: 800, marginBottom: '12px' }}>Waiting for Signal...</h3>
                        <p style={{ color: 'var(--text-muted)', marginBottom: '32px' }}>Share this encrypted Room ID with the other participant to establish a secure link.</p>
                        <div style={{
                            padding: '24px 40px',
                            background: 'rgba(255,123,0,0.05)',
                            borderRadius: '24px',
                            border: '1px dashed var(--accent-orange)',
                            fontFamily: 'monospace',
                            fontSize: '2rem',
                            letterSpacing: '8px',
                            fontWeight: 900,
                            color: 'var(--accent-orange)',
                            display: 'inline-block',
                            userSelect: 'all',
                            cursor: 'pointer',
                            position: 'relative'
                        }} title="Double click to copy" onDoubleClick={(e) => {
                            navigator.clipboard.writeText(roomId);
                            alert('Room ID copied to clipboard!');
                        }}>
                            {roomId}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

export default CallView;
