import { useState, useCallback } from 'react';
import RoomJoin from './components/RoomJoin.jsx';
import CallView from './components/CallView.jsx';
import { useSocket } from './hooks/useSocket.js';

function App() {
    const { socket, connected, createRoom, joinRoom, setRole } = useSocket();
    const [appState, setAppState] = useState('idle'); // idle | joined
    const [roomId, setRoomId] = useState('');
    const [role, setUserRole] = useState(null); // 'speaker' | 'typer'

    const handleCreateRoom = useCallback(async (selectedRole) => {
        try {
            const result = await createRoom();
            setRoomId(result.roomId);
            setUserRole(selectedRole);
            setRole(selectedRole);
            setAppState('joined');
        } catch (err) {
            alert('Failed to create room: ' + err.message);
        }
    }, [createRoom, setRole]);

    const handleJoinRoom = useCallback(async (id, selectedRole) => {
        try {
            await joinRoom(id.toUpperCase());
            setRoomId(id.toUpperCase());
            setUserRole(selectedRole);
            setRole(selectedRole);
            setAppState('joined');
        } catch (err) {
            alert('Failed to join room: ' + err.message);
        }
    }, [joinRoom, setRole]);

    const handleLeave = useCallback(() => {
        window.location.reload();
    }, []);

    return (
        <div className="app-container">
            <header className="app-header">
                <div className="logo-container">
                    <div className="logo-icon">🎙️</div>
                    <h1 className="app-logo">
                        Silent<span>Call</span>
                    </h1>
                </div>

                {appState === 'idle' ? (
                    <>
                        <h2 className="hero-title" style={{ fontSize: 'clamp(2rem, 8vw, 3.5rem)' }}>
                            Speak freely. <br />
                            <span className="shining-text" data-text="Respond in Silence.">Respond in Silence.</span>
                        </h2>
                        <p className="app-subtitle" style={{ fontSize: 'clamp(0.95rem, 3vw, 1.1rem)', maxWidth: '500px' }}>
                            Bridging the gap between voice and text with high-fidelity, <br />
                            real-time speech synthesis and decentralized signaling.
                        </p>
                    </>
                ) : (
                    <>
                        <h2 className="hero-title" style={{ fontSize: 'clamp(1.5rem, 5vw, 2rem)' }}>
                            Room <span className="shining-text" data-text={roomId}>{roomId}</span>
                        </h2>
                        <p className="app-subtitle">
                            Connected as <strong style={{ color: 'var(--accent-orange)' }}>{role === 'speaker' ? '🎙️ The Speaker' : '⌨️ The Typer'}</strong>
                        </p>
                    </>
                )}
            </header>

            {appState === 'idle' ? (
                <RoomJoin
                    connected={connected}
                    onCreateRoom={handleCreateRoom}
                    onJoinRoom={handleJoinRoom}
                />
            ) : (
                <CallView
                    socket={socket}
                    roomId={roomId}
                    role={role}
                    onLeave={handleLeave}
                />
            )}
        </div>
    );
}

export default App;
