function UserAView({ isMuted, onToggleMute }) {
    return (
        <div className="user-a-view" style={{ padding: '40px', textAlign: 'center' }}>
            <div className="user-a-info" style={{ marginBottom: '40px' }}>
                <div className="user-a-icon" style={{
                    fontSize: '4rem',
                    marginBottom: '20px',
                    background: 'var(--accent-gradient)',
                    WebkitBackgroundClip: 'text',
                    WebkitTextFillColor: 'transparent',
                    filter: 'drop-shadow(0 0 20px var(--accent-orange-glow))'
                }}>🎙️</div>
                <h2 style={{ fontSize: '2rem', fontWeight: 800, marginBottom: '12px' }}>You are the <span className="shining-text" data-text="Speaker">Speaker</span></h2>
                <p style={{ color: 'var(--text-muted)', maxWidth: '400px', margin: '0 auto', lineHeight: '1.6' }}>
                    Your microphone is currently live. The other participant will type their responses, which will be read back to you in real-time.
                </p>
            </div>

            <div className="mic-controls" style={{ display: 'flex', justifyContent: 'center', marginBottom: '32px' }}>
                <button
                    className={`mic-btn ${isMuted ? 'muted' : 'active'}`}
                    onClick={onToggleMute}
                    title={isMuted ? 'Unmute' : 'Mute'}
                    style={{
                        width: '100px',
                        height: '100px',
                        borderRadius: '50%',
                        border: 'none',
                        fontSize: '2.5rem',
                        cursor: 'pointer',
                        transition: 'all 0.4s cubic-bezier(0.2, 0.8, 0.2, 1)',
                        background: isMuted ? 'rgba(255,255,255,0.05)' : 'var(--accent-gradient)',
                        boxShadow: isMuted ? 'none' : '0 20px 40px -10px rgba(255, 96, 0, 0.5)',
                        border: '4px solid var(--bg-primary)',
                        color: 'white'
                    }}
                >
                    {isMuted ? '🔇' : '🎤'}
                </button>
            </div>

            <div style={{
                textAlign: 'center',
                color: isMuted ? 'var(--text-muted)' : 'var(--accent-orange)',
                fontSize: '0.9rem',
                fontWeight: 700,
                letterSpacing: '2px',
                textTransform: 'uppercase',
                transition: 'all 0.4s ease',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '10px'
            }}>
                {!isMuted && <div style={{ width: '8px', height: '8px', background: 'var(--accent-orange)', borderRadius: '50%', animation: 'pulse 1s infinite' }}></div>}
                {isMuted ? 'Microphone Muted' : 'Live Broadcast Active'}
            </div>
        </div>
    );
}

export default UserAView;
