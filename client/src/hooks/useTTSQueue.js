import { useState, useRef, useCallback } from 'react';

export function useTTSQueue(replaceTrack) {
    const [queue, setQueue] = useState([]);
    const [isSpeaking, setIsSpeaking] = useState(false);
    const isPlayingRef = useRef(false);
    const queueRef = useRef([]);
    const audioContextRef = useRef(null);
    const currentSourceRef = useRef(null);
    const silentTrackRef = useRef(null);
    const mediaStreamDestRef = useRef(null);

    // Initialize AudioContext and MediaStreamDestination
    const getAudioContext = useCallback(() => {
        if (!audioContextRef.current) {
            const ctx = new AudioContext();
            const dest = ctx.createMediaStreamDestination();
            audioContextRef.current = ctx;
            mediaStreamDestRef.current = dest;

            // Create a silent track for when not speaking
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            gain.gain.value = 0;
            osc.connect(gain);
            gain.connect(dest);
            osc.start();

            silentTrackRef.current = dest.stream.getAudioTracks()[0];
        }
        return { ctx: audioContextRef.current, dest: mediaStreamDestRef.current };
    }, []);

    // Process the next item in the queue
    const processQueue = useCallback(async () => {
        if (isPlayingRef.current || queueRef.current.length === 0) return;

        isPlayingRef.current = true;
        setIsSpeaking(true);

        const item = queueRef.current[0];

        // Update queue state to mark this item as playing
        setQueue(prev => prev.map((q, i) =>
            i === 0 ? { ...q, status: 'playing' } : q
        ));

        try {
            // Fetch the TTS audio
            const response = await fetch('/api/tts', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ text: item.text })
            });

            if (!response.ok) throw new Error('TTS request failed');

            const { audioUrl } = await response.json();

            // Fetch the audio file as ArrayBuffer
            const audioResponse = await fetch(audioUrl);
            const arrayBuffer = await audioResponse.arrayBuffer();

            // Decode audio data
            const { ctx, dest } = getAudioContext();
            const audioBuffer = await ctx.decodeAudioData(arrayBuffer);

            // Create a new MediaStreamDestination for this playback
            const playbackDest = ctx.createMediaStreamDestination();
            const source = ctx.createBufferSource();
            source.buffer = audioBuffer;
            source.connect(playbackDest);
            currentSourceRef.current = source;

            // Replace the WebRTC track with the TTS audio track
            const ttsTrack = playbackDest.stream.getAudioTracks()[0];
            await replaceTrack(ttsTrack);

            // Play the audio
            await new Promise((resolve) => {
                source.onended = resolve;
                source.start(0);
            });

            // Restore silent track after playback
            if (silentTrackRef.current) {
                await replaceTrack(silentTrackRef.current);
            }
        } catch (error) {
            console.error('[TTS Queue] Error:', error);
        }

        // Remove processed item from queue
        queueRef.current = queueRef.current.slice(1);
        setQueue(prev => prev.slice(1));
        isPlayingRef.current = false;

        if (queueRef.current.length === 0) {
            setIsSpeaking(false);
        }

        // Process next item if any
        processQueue();
    }, [getAudioContext, replaceTrack]);

    // Add a message to the queue
    const addToQueue = useCallback((text) => {
        const item = {
            id: Date.now().toString(),
            text,
            status: 'queued'
        };

        queueRef.current = [...queueRef.current, item];
        setQueue(prev => [...prev, item]);

        // Start processing if not already
        if (!isPlayingRef.current) {
            processQueue();
        }
    }, [processQueue]);

    // Stop speaking and clear the queue
    const stopSpeaking = useCallback(async () => {
        // Stop current audio source
        if (currentSourceRef.current) {
            try {
                currentSourceRef.current.stop();
            } catch (e) {
                // Already stopped
            }
        }

        // Clear queue
        queueRef.current = [];
        setQueue([]);
        isPlayingRef.current = false;
        setIsSpeaking(false);

        // Restore silent track
        if (silentTrackRef.current) {
            await replaceTrack(silentTrackRef.current);
        }
    }, [replaceTrack]);

    return {
        queue,
        isSpeaking,
        addToQueue,
        stopSpeaking
    };
}
