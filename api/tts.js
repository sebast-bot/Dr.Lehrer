// Optionale Vorlese-Stimme über ElevenLabs.
// Nur aktiv, wenn ELEVENLABS_API_KEY gesetzt ist. Sonst nutzt die App die Stimme des Handys.
// ELEVENLABS_VOICE_ID wählt die Stimme (Standard: "Liam", junge, klare Männerstimme).
export default async function handler(req, res) {
  const key = process.env.ELEVENLABS_API_KEY;
  if (!key) return res.status(404).json({ fehler: "aus" });
  if (req.method !== "POST") return res.status(405).end();
  if (process.env.APP_CODE && req.headers["x-app-code"] !== process.env.APP_CODE) return res.status(401).end();
  const body = typeof req.body === "string" ? JSON.parse(req.body || "{}") : (req.body || {});
  const text = String(body.text || "").slice(0, 2500);
  if (!text.trim()) return res.status(400).end();
  // Erlaubte Stimmen zum Auswählen in der App (ElevenLabs-Standardstimmen, männlich)
  const ERLAUBT = ["TX3LPaxmHKxFdv7VOQHJ", "bIHbv24MWmeRgasZH58o", "iP95p4xoKVk53GoZ742B", "cjVigY5qzO86Huf0OWal", "IKne3meq5aSn9XLyUdCD", "nPczCjzI2devNBz1zQrb", "onwK4e9ZLuTAKqWW03F9", "JBFqnCBsd6RMkjVDRZzb"];
  const voice = ERLAUBT.includes(body.voice) ? body.voice : (process.env.ELEVENLABS_VOICE_ID || "TX3LPaxmHKxFdv7VOQHJ");
  const r = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(voice)}`, {
    method: "POST",
    headers: { "xi-api-key": key, "Content-Type": "application/json", Accept: "audio/mpeg" },
    body: JSON.stringify({ text, model_id: "eleven_multilingual_v2", voice_settings: { stability: 0.45, similarity_boost: 0.8, style: 0.15, use_speaker_boost: true } }),
  });
  if (!r.ok) return res.status(502).json({ fehler: "tts" });
  res.setHeader("Content-Type", "audio/mpeg");
  res.status(200).send(Buffer.from(await r.arrayBuffer()));
}
