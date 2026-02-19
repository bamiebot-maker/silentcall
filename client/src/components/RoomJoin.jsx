import { useState } from 'react';

function RoomJoin({ connected, onCreateRoom, onJoinRoom }) {
    const [roomInput, setRoomInput] = useState('');
    const [selectedRole, setSelectedRole] = useState(null);
    const [mode, setMode] = useState(null); // null | 'create' | 'join'

    const handleSubmit = () => {
        if (!selectedRole) {
            alert('Please select your role first');
            return;
        }
        if (mode === 'create') {
            onCreateRoom(selectedRole);
        } else if (mode === 'join' && roomInput.trim()) {
            onJoinRoom(roomInput.trim(), selectedRole);
        }
    };

    return (
        <div className="room-join">
            <div className="glass-card room-join-card" style={{ padding: 'clamp(20px, 5vw, 40px)', maxWidth: '500px', width: '100%', margin: '0 auto' }}>
                <div style={{ textAlign: 'center', marginBottom: 'clamp(20px, 5vw, 40px)' }}>
                    <h2 style={{ fontSize: 'clamp(1.5rem, 5vw, 2rem)', marginBottom: '8px', fontWeight: 800 }}>Welcome to <span className="shining-text" data-text="SilentCall">SilentCall</span></h2>
                    <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>Real-time communication, redefined for silence.</p>
                </div>

                {/* Role Selection */}
                <div className="room-join-section">
                    <h3 style={{ fontSize: '1rem', color: 'var(--accent-orange)', textTransform: 'uppercase', letterSpacing: '2px', marginBottom: '20px', textAlign: 'center' }}>Step 1: Choose Your Role</h3>
                    <div className="role-buttons" style={{ display: 'flex', gap: '16px' }}>
                        <button
                            className={`btn ${selectedRole === 'speaker' ? 'btn-primary' : 'btn-secondary'}`}
                            onClick={() => setSelectedRole('speaker')}
                            style={{
                                flex: 1,
                                padding: 'clamp(20px, 5vw, 32px) 16px',
                                flexDirection: 'column',
                                gap: '12px',
                                borderRadius: '24px',
                                background: selectedRole === 'speaker' ? 'var(--accent-gradient)' : 'rgba(255,255,255,0.03)',
                                border: selectedRole === 'speaker' ? 'none' : '1px solid var(--border-glass)',
                                minHeight: '140px'
                            }}
                        >
                            <span style={{ fontSize: 'clamp(2rem, 5vw, 2.5rem)' }}>🎙️</span>
                            <span style={{ fontWeight: 800, fontSize: '1.1rem' }}>The Speaker</span>
                            <span style={{ fontSize: '0.75rem', opacity: 0.7, fontWeight: 400 }}>Voice only</span>
                        </button>
                        <button
                            className={`btn ${selectedRole === 'typer' ? 'btn-primary' : 'btn-secondary'}`}
                            onClick={() => setSelectedRole('typer')}
                            style={{
                                flex: 1,
                                padding: 'clamp(20px, 5vw, 32px) 16px',
                                flexDirection: 'column',
                                gap: '12px',
                                borderRadius: '24px',
                                background: selectedRole === 'typer' ? 'var(--accent-gradient)' : 'rgba(255,255,255,0.03)',
                                border: selectedRole === 'typer' ? 'none' : '1px solid var(--border-glass)',
                                minHeight: '140px'
                            }}
                        >
                            <span style={{ fontSize: 'clamp(2rem, 5vw, 2.5rem)' }}>⌨️</span>
                            <span style={{ fontWeight: 800, fontSize: '1.1rem' }}>The Typer</span>
                            <span style={{ fontSize: '0.75rem', opacity: 0.7, fontWeight: 400 }}>Text-to-Speech</span>
                        </button>
                    </div>
                </div>

                {selectedRole && (
                    <div style={{ marginTop: '40px', animation: 'fadeInUp 0.6s cubic-bezier(0.2, 0.8, 0.2, 1)' }}>
                        <h3 style={{ fontSize: '1rem', color: 'var(--accent-orange)', textTransform: 'uppercase', letterSpacing: '2px', marginBottom: '20px', textAlign: 'center' }}>Step 2: Room Connection</h3>

                        <div style={{ background: 'rgba(0,0,0,0.2)', padding: '24px', borderRadius: '24px', border: '1px solid var(--border-glass)' }}>
                            <div className="room-join-section">
                                <button
                                    className="btn btn-primary"
                                    style={{ width: '100%', padding: '16px', borderRadius: '12px', fontWeight: 700 }}
                                    onClick={() => {
                                        setMode('create');
                                        onCreateRoom(selectedRole);
                                    }}
                                    disabled={!connected}
                                >
                                    {connected ? '✦ Create New Room' : '⟳ Connecting to Cloud...'}
                                </button>
                            </div>

                            <div className="room-join-divider" style={{ margin: '20px 0', opacity: 0.3 }}>or enter room ID</div>

                            <div className="room-join-section">
                                <div className="room-id-input-group" style={{ position: 'relative' }}>
                                    <input
                                        className="input"
                                        type="text"
                                        placeholder="EX: ABCD12"
                                        value={roomInput}
                                        onChange={(e) => setRoomInput(e.target.value.toUpperCase())}
                                        maxLength={8}
                                        style={{
                                            background: 'rgba(255,255,255,0.05)',
                                            padding: '16px 20px',
                                            paddingRight: '80px',
                                            borderRadius: '12px',
                                            textAlign: 'center',
                                            fontSize: '1.2rem',
                                            fontWeight: 800,
                                            letterSpacing: '2px'
                                        }}
                                        onKeyDown={(e) => {
                                            if (e.key === 'Enter' && roomInput.trim()) {
                                                onJoinRoom(roomInput.trim(), selectedRole);
                                            }
                                        }}
                                    />
                                    <button
                                        className="btn btn-primary"
                                        style={{
                                            position: 'absolute',
                                            right: '6px',
                                            top: '6px',
                                            bottom: '6px',
                                            padding: '0 20px',
                                            borderRadius: '8px',
                                            fontSize: '0.8rem'
                                        }}
                                        onClick={() => {
                                            if (roomInput.trim()) {
                                                onJoinRoom(roomInput.trim(), selectedRole);
                                            }
                                        }}
                                        disabled={!connected || !roomInput.trim()}
                                    >
                                        JOIN
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                )}

                {!connected && (
                    <div style={{
                        textAlign: 'center',
                        color: 'var(--accent-orange)',
                        fontSize: '0.8rem',
                        marginTop: '24px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '8px'
                    }}>
                        <div style={{ width: '8px', height: '8px', background: 'var(--accent-orange)', borderRadius: '50%', animation: 'pulse 1s infinite' }}></div>
                        Connecting to Secure Signaling Hub...
                    </div>
                )}
            </div>
        </div>
    );
}

export default RoomJoin;
