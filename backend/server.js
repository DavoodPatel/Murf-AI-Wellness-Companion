import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import axios from "axios";

dotenv.config({ path: "./backend/.env" });

const app = express();
const PORT = process.env.PORT || 5174;
const MURF_API_KEY = process.env.MURF_API_KEY;
const MURF_API = "https://api.murf.ai/v1";

// Warn if no API key
if (!MURF_API_KEY) {
  console.warn("⚠️ Missing MURF_API_KEY in backend/.env — TTS routes will fail.");
}

app.use(cors());
app.use(express.json({ limit: "2mb" }));

// Simple health check
app.get("/api/health", (_req, res) => {
  res.json({ message: "Backend is running ✅" });
});

// ✅ List available voices
app.get("/api/voices", async (_req, res) => {
  try {
    const r = await axios.get(`${MURF_API}/speech/voices`, {
      headers: { "api-key": MURF_API_KEY },
    });
    res.json(r.data || []);
  } catch (e) {
    console.error("voices error:", e?.response?.data || e.message);
    res.status(500).json({ error: "Failed to fetch voices", details: e?.response?.data });
  }
});

// ✅ Generate speech (non-streaming)
app.post("/api/tts", async (req, res) => {
  const {
    text,
    voiceId,
    format = "MP3",
    sampleRate = 44100,
    channelType = "MONO",
    encodeAsBase64 = false,
  } = req.body || {};

  try {
    const r = await axios.post(
      `${MURF_API}/speech/generate`,
      { text, voiceId, format, sampleRate, channelType, encodeAsBase64 },
      { headers: { "api-key": MURF_API_KEY } }
    );
    res.json(r.data);
  } catch (e) {
    console.error("tts error:", e?.response?.data || e.message);
    res
      .status(e?.response?.status || 500)
      .json({ error: "TTS generate failed", details: e?.response?.data });
  }
});

// ✅ Streaming speech (low-latency)
app.post("/api/tts/stream", async (req, res) => {
  const {
    text,
    voiceId,
    format = "MP3",
    sampleRate = 44100,
    channelType = "MONO",
  } = req.body || {};

  try {
    const r = await axios.post(
      `${MURF_API}/speech/stream`,
      { text, voiceId, format, sampleRate, channelType },
      { headers: { "api-key": MURF_API_KEY }, responseType: "stream" }
    );

    const ct = (format || "MP3").toUpperCase();
    const map = {
      MP3: "audio/mpeg",
      WAV: "audio/wav",
      FLAC: "audio/flac",
      PCM: "audio/L16",
      OGG: "audio/ogg",
    };
    res.setHeader("Content-Type", map[ct] || "audio/mpeg");

    r.data.on("error", (e) => {
      console.error("Upstream stream error", e);
      res.destroy(e);
    });

    r.data.pipe(res);
  } catch (e) {
    console.error("stream error:", e?.response?.data || e.message);
    if (!res.headersSent) {
      res
        .status(e?.response?.status || 500)
        .json({ error: "TTS stream failed", details: e?.response?.data });
    }
  }
});

// ✅ Start server
app.listen(PORT, () => {
  console.log(`✅ Backend listening on http://localhost:${PORT}`);
});
