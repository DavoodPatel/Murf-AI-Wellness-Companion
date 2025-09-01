import { useEffect, useRef, useState } from "react";
import "./App.css";

const API = (p) =>
    (import.meta.env.VITE_API_URL || "http://localhost:5174") + p;

export default function App() {
    return (
        <div className="container flex-col">
            <header className="flex-between mb-4">
                <h1>🎙️ Wellness Companion</h1>
                <a
                    href="/"
                    onClick={(e) => e.preventDefault()}
                >
                    Murf Powered
                </a>
            </header>

            <div className="grid-3 gap-4">
                <div className="grid-2 gap-4">
                    <TTSPlayground />
                    <Meditations />
                </div>
                <div className="flex-col gap-4">
                    <Affirmations />
                    <MoodCheckin />
                </div>
            </div>
            <div className="bubbles-container">
                <div className="bubble"></div>
                <div className="bubble"></div>
                <div className="bubble"></div>
                <div className="bubble"></div>
                <div className="bubble"></div>
            </div>


            <footer className="text-center mb-4">
                Built for the Murf Coding Challenge
            </footer>
        </div>
    );
}

function useVoices() {
    const [voices, setVoices] = useState([]);
    const [voiceId, setVoiceId] = useState("");

    useEffect(() => {
        fetch(API("/api/voices"))
            .then((r) => r.json())
            .then((v) => {
                setVoices(v || []);
                if (v?.[0]?.voiceId) setVoiceId(v[0].voiceId);
            })
            .catch(() => { });
    }, []);

    return { voices, voiceId, setVoiceId };
}

/* ---------- TTS Playground ---------- */
function TTSPlayground() {
    const { voices, voiceId, setVoiceId } = useVoices();
    const [text, setText] = useState(
        "Hey, take a deep breath. Let’s do a quick 30-second focus check-in. How are you feeling right now?"
    );
    const [loading, setLoading] = useState(false);
    const audioRef = useRef(null);

    const generate = async () => {
        setLoading(true);
        try {
            const r = await fetch(API("/api/tts"), {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ text, voiceId, format: "MP3" }),
            });
            const data = await r.json();
            if (!r.ok) throw new Error(data?.error || "TTS failed");
            if (data?.audioFile) {
                audioRef.current.src = data.audioFile;
                await audioRef.current.play();
            } else if (data?.encodedAudio) {
                audioRef.current.src = `data:audio/mpeg;base64,${data.encodedAudio}`;
                await audioRef.current.play();
            }
        } catch (e) {
            alert(e.message);
        } finally {
            setLoading(false);
        }
    };

    const stream = async () => {
        setLoading(true);
        try {
            const r = await fetch(API("/api/tts/stream"), {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ text, voiceId, format: "MP3" }),
            });
            if (!r.ok || !r.body) throw new Error("Streaming failed");
            const reader = r.body.getReader();
            const chunks = [];
            while (true) {
                const { value, done } = await reader.read();
                if (done) break;
                chunks.push(value);
            }
            const blob = new Blob(chunks, { type: "audio/mpeg" });
            const url = URL.createObjectURL(blob);
            audioRef.current.src = url;
            await audioRef.current.play();
        } catch (e) {
            alert(e.message);
        } finally {
            setLoading(false);
        }
    };

    return (
        <section className="card">
            <h2 className="mb-3">TTS Playground</h2>
            <div className="grid-2 gap-3 mb-3">
                <div>
                    <label>Voice</label>
                    <select
                        value={voiceId}
                        onChange={(e) => setVoiceId(e.target.value)}
                    >
                        {voices.map((v) => (
                            <option key={v.voiceId} value={v.voiceId}>
                                {v.displayName} — {v.locale}
                            </option>
                        ))}
                    </select>
                </div>
                <div>
                    <label>Prompt</label>
                    <textarea
                        className="full-width"
                        value={text}
                        onChange={(e) => setText(e.target.value)}
                    />
                </div>
            </div>
            <div className="flex gap-3">
                <button className="btn btn-primary" onClick={generate} disabled={loading}>
                    {loading ? "Working…" : "Generate MP3"}
                </button>
                <button className="btn btn-secondary" onClick={stream} disabled={loading}>
                    {loading ? "Working…" : "Ultra-low-latency Stream"}
                </button>
            </div>
            <audio ref={audioRef} controls className="mt-3 full-width" />
        </section>
    );
}

/* ---------- Meditations ---------- */
function Meditations() {
    const { voices, voiceId, setVoiceId } = useVoices();
    const [duration, setDuration] = useState(5);
    const audioRef = useRef(null);
    const [loading, setLoading] = useState(false);

    const SCRIPTS = {
        5: `Let's begin a five-minute breathing practice. Sit comfortably. Inhale gently for four… hold… exhale for six… Allow your shoulders to soften…`,
        10: `Welcome to a ten-minute grounding meditation. Notice the points of contact with the chair. Inhale through the nose… exhale through the mouth… bring attention back when the mind wanders…`,
        15: `This fifteen-minute body scan helps you release tension. Start at the crown of your head… slowly move attention down to your forehead, jaw, neck, shoulders…`,
    };

    const play = async () => {
        setLoading(true);
        try {
            const text = SCRIPTS[duration];
            const r = await fetch(API("/api/tts/stream"), {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ text, voiceId, format: "MP3" }),
            });
            if (!r.ok || !r.body) throw new Error("Streaming failed");
            const reader = r.body.getReader();
            const chunks = [];
            while (true) {
                const { value, done } = await reader.read();
                if (done) break;
                chunks.push(value);
            }
            const blob = new Blob(chunks, { type: "audio/mpeg" });
            const url = URL.createObjectURL(blob);
            audioRef.current.src = url;
            await audioRef.current.play();
        } catch (e) {
            alert(e.message);
        } finally {
            setLoading(false);
        }
    };

    return (
        <section className="card">
            <h2 className="mb-3">Guided Meditations</h2>
            <div className="grid-3 gap-3">
                <div>
                    <label>Duration</label>
                    <select
                        value={duration}
                        onChange={(e) => setDuration(Number(e.target.value))}
                    >
                        <option value={5}>5 minutes</option>
                        <option value={10}>10 minutes</option>
                        <option value={15}>15 minutes</option>
                    </select>
                </div>
                <div>
                    <label>Voice</label>
                    <select
                        value={voiceId}
                        onChange={(e) => setVoiceId(e.target.value)}
                    >
                        {voices.map((v) => (
                            <option key={v.voiceId} value={v.voiceId}>
                                {v.displayName} — {v.locale}
                            </option>
                        ))}
                    </select>
                </div>
                <div className="flex">
                    <button className="btn btn-primary full-width" onClick={play} disabled={loading}>
                        {loading ? "Preparing…" : "Play Meditation"}
                    </button>
                </div>
            </div>
            <audio ref={audioRef} controls className="mt-3 full-width" />
        </section>
    );
}

/* ---------- Affirmations ---------- */
function Affirmations() {
    const { voices, voiceId, setVoiceId } = useVoices();
    const [line, setLine] = useState("");
    const audioRef = useRef(null);
    const AFFS = [
        "You are doing your best, and that is enough.",
        "Every breath you take brings calm and clarity.",
        "You are safe, you are grounded, you are present.",
        "Progress over perfection—small steps count.",
    ];

    const speak = async () => {
        const text = line || AFFS[Math.floor(Math.random() * AFFS.length)];
        setLine(text);
        try {
            const r = await fetch(API("/api/tts/stream"), {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ text, voiceId, format: "MP3" }),
            });
            const reader = r.body.getReader();
            const chunks = [];
            while (true) {
                const { value, done } = await reader.read();
                if (done) break;
                chunks.push(value);
            }
            const blob = new Blob(chunks, { type: "audio/mpeg" });
            const url = URL.createObjectURL(blob);
            audioRef.current.src = url;
            await audioRef.current.play();
        } catch (e) {
            alert("Playback failed");
        }
    };

    return (
        <section className="card">
            <h2 className="mb-3">Affirmation of the Day</h2>
            <div className="flex-col gap-2">
                <textarea
                    className="full-width"
                    placeholder="Write your own or let me pick one"
                    value={line}
                    onChange={(e) => setLine(e.target.value)}
                />
                <div className="grid-2 gap-2">
                    <select
                        value={voiceId}
                        onChange={(e) => setVoiceId(e.target.value)}
                    >
                        {voices.map((v) => (
                            <option key={v.voiceId} value={v.voiceId}>
                                {v.displayName} — {v.locale}
                            </option>
                        ))}
                    </select>
                    <button className="btn btn-primary" onClick={speak}>
                        Speak
                    </button>
                </div>
                <audio ref={audioRef} controls className="full-width" />
            </div>
        </section>
    );
}

/* ---------- Mood Checkin ---------- */
function MoodCheckin() {
    const { voices, voiceId, setVoiceId } = useVoices();
    const [mood, setMood] = useState("stressed");
    const [note, setNote] = useState("");
    const audioRef = useRef(null);

    const RESPONSES = {
        stressed:
            "I hear you. Stress can feel heavy. Try a slow inhale for four, hold for two, exhale for six. You are allowed to pause.",
        sad: "It’s okay to feel sad. Your feelings matter. Be gentle with yourself today—small acts of care go a long way.",
        anxious:
            "Anxiety comes and goes like waves. Let’s ride this one together. Place a hand on your chest, and breathe with me.",
        lonely:
            "Feeling lonely is human. You’re not alone in this experience. Reach out to someone, or let’s take a mindful minute now.",
    };

    const talk = async () => {
        const text = `${RESPONSES[mood]} ${note ? "Here’s a personal nudge: " + note : ""}`;
        try {
            const r = await fetch(API("/api/tts/stream"), {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ text, voiceId, format: "MP3" }),
            });
            const reader = r.body.getReader();
            const chunks = [];
            while (true) {
                const { value, done } = await reader.read();
                if (done) break;
                chunks.push(value);
            }
            const blob = new Blob(chunks, { type: "audio/mpeg" });
            const url = URL.createObjectURL(blob);
            audioRef.current.src = url;
            await audioRef.current.play();
        } catch (e) {
            alert("Playback failed");
        }
    };

    return (
        <section className="card">
            <h2 className="mb-3">Mood Check-in</h2>
            <div className="flex-col gap-2">
                <div className="grid-2 gap-2">
                    <select
                        value={mood}
                        onChange={(e) => setMood(e.target.value)}
                    >
                        <option value="stressed">Stressed</option>
                        <option value="sad">Sad</option>
                        <option value="anxious">Anxious</option>
                        <option value="lonely">Lonely</option>
                    </select>
                    <select
                        value={voiceId}
                        onChange={(e) => setVoiceId(e.target.value)}
                    >
                        <VoiceOptions />
                    </select>
                </div>
                <textarea
                    className="full-width"
                    placeholder="Anything you’d like me to know? (optional)"
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                />
                <button className="btn btn-primary" onClick={talk}>
                    Speak Support
                </button>
                <audio ref={audioRef} controls className="full-width" />
            </div>
        </section>
    );
}


function VoiceOptions() {
    const { voices } = useVoices();
    return (
        <>
            {voices.map((v) => (
                <option key={v.voiceId} value={v.voiceId}>
                    {v.displayName} — {v.locale}
                </option>
            ))}
        </>
    );
}
