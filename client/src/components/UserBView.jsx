import { useState, useRef } from 'react';
import { useTTSQueue } from '../hooks/useTTSQueue.js';

const QUICK_REPLIES = [
    'Hello!',
    'Yes, I agree.',
    'No, I disagree.',
    'Can you repeat that?',
    'Give me a moment.',
    'Thank you!',
    'Goodbye!'
];

function UserBView({ replaceTrack, connectionState }) {
    const { queue, isSpeaking, addToQueue, stopSpeaking } = useTTSQueue(replaceTrack);
    const [text, setText] = useState('');
    const inputRef = useRef(null);

    const handleSend = () => {
        const msg = text.trim();
        if (!msg) return;
        addToQueue(msg);
        setText('');
        inputRef.current?.focus();
    };

    const handleKeyDown = (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            handleSend();
        }
    };

    const handleQuickReply = (reply) => {
        addToQueue(reply);
    };

    return (
        <div className="user-b-view">
            {/* Speaking Indicator */}
            {isSpeaking && (
                <div className="speaking-indicator speaking-glow">
                    <div className="wave-bars">
                        <div className="wave-bar" style={{ background: 'var(--accent-orange)' }}></div>
                        <div className="wave-bar" style={{ background: 'var(--accent-orange)' }}></div>
                        <div className="wave-bar" style={{ background: 'var(--accent-orange)' }}></div>
                        <div className="wave-bar" style={{ background: 'var(--accent-orange)' }}></div>
                        <div className="wave-bar" style={{ background: 'var(--accent-orange)' }}></div>
                    </div>
                    <span style={{ color: 'var(--accent-orange)', fontWeight: 700 }}>ON AIR: Broadcasting Voice</span>
                    <button
                        className="btn btn-danger"
                        onClick={stopSpeaking}
                        style={{ padding: '6px 16px', fontSize: '0.75rem', marginLeft: 'auto', borderRadius: '100px' }}
                    >
                        ■ Stop
                    </button>
                </div>
            )}

            {/* Message Compose */}
            <h3 style={{ fontSize: '1.4rem', marginBottom: '20px', fontWeight: 800 }}>Type to <span className="shining-text" data-text="Speak">Speak</span></h3>
            <div className="message-compose">
                <div className="message-input-row" style={{ gap: '12px', marginBottom: '32px' }}>
                    <input
                        ref={inputRef}
                        className="input"
                        type="text"
                        placeholder="Type anything here..."
                        value={text}
                        onChange={(e) => setText(e.target.value)}
                        onKeyDown={handleKeyDown}
                        disabled={connectionState === 'failed'}
                        style={{
                            background: 'rgba(0,0,0,0.3)',
                            border: '1px solid var(--border-glass)',
                            padding: 'clamp(14px, 4vw, 20px) 24px',
                            fontSize: 'clamp(0.9rem, 4vw, 1.1rem)'
                        }}
                        autoFocus
                    />
                    <button
                        className="btn btn-primary"
                        onClick={handleSend}
                        disabled={!text.trim() || connectionState === 'failed'}
                        style={{ padding: '0 clamp(20px, 5vw, 32px)', minWidth: '80px' }}
                    >
                        Send
                    </button>
                </div>

                {/* Suggestions - Reference UI style */}
                <div>
                    <h4 style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '2px', marginBottom: '16px' }}>Suggested Interactions</h4>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '12px' }}>
                        <div className="quick-action-card" onClick={() => handleQuickReply("Hello! Can you hear me clearly?")}>
                            <div className="action-icon">👋</div>
                            <div className="action-details">
                                <h4>Test Connection</h4>
                                <p>Quickly check if the speaker can hear you.</p>
                            </div>
                        </div>
                        <div className="quick-action-card" onClick={() => handleQuickReply("I'm in a quiet environment, so I'll be typing my responses.")}>
                            <div className="action-icon">🤫</div>
                            <div className="action-details">
                                <h4>Explain Status</h4>
                                <p>Tell them why you're not using audio.</p>
                            </div>
                        </div>
                        <div className="quick-action-card" onClick={() => handleQuickReply("That's exactly what I was thinking. I agree.")}>
                            <div className="action-icon">💡</div>
                            <div className="action-details">
                                <h4>Give Feedback</h4>
                                <p>Express your agreement with the speaker.</p>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* Message Queue */}
            <div className="message-queue" style={{ marginTop: '40px' }}>
                <div className="queue-header">
                    <h4 style={{ color: 'var(--accent-orange)', fontSize: '0.8rem' }}>LIVE TRANSMISSION QUEUE ({queue.length})</h4>
                    {queue.length > 0 && (
                        <button
                            className="btn btn-ghost"
                            onClick={stopSpeaking}
                            style={{ fontSize: '0.75rem', textDecoration: 'underline' }}
                        >
                            Clear Memory
                        </button>
                    )}
                </div>

                {queue.length > 0 ? (
                    <div className="queue-list">
                        {queue.map((item, index) => (
                            <div key={item.id} className={`queue-item ${item.status === 'playing' ? 'playing' : ''}`} style={{ borderRadius: '16px', background: 'rgba(255,123,0,0.05)', border: item.status === 'playing' ? '1px solid var(--accent-orange)' : '1px solid var(--border-glass)' }}>
                                <span className="queue-item-icon" style={{ fontSize: '1.2rem' }}>
                                    {item.status === 'playing' ? '🎙️' : '⏳'}
                                </span>
                                <span className="queue-item-text" style={{ fontSize: '1rem' }}>{item.text}</span>
                                {item.status === 'playing' && (
                                    <span className="shining-text" style={{ fontSize: '0.6rem', marginLeft: 'auto' }}>
                                        BROADCASTING
                                    </span>
                                )}
                            </div>
                        ))}
                    </div>
                ) : (
                    <div className="queue-empty" style={{ opacity: 0.5, borderStyle: 'dashed' }}>
                        Type messages to populate the speech queue.
                    </div>
                )}
            </div>
        </div>
    );
}

export default UserBView;
