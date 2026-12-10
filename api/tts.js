// Optionale Vorlese-Stimme über ElevenLabs.
// Nur aktiv, wenn ELEVENLABS_API_KEY gesetzt ist. Sonst nutzt die App die Stimme des Handys.
// ELEVENLABS_VOICE_ID wählt die Stimme (Standard: "Liam", junge, klare Männerstimme).
export default async function handler(req, res) {
  const key = process.env.ELEVENLABS_API_KEY;
  if (!key) return res.status(404).json({ fehler: "aus", detail: "ELEVENLABS_API_KEY fehlt" });
  // Kurzer Selbsttest ohne Zugangscode: /api/tts?test=1 (erzeugt nur ein Wort)
  if (req.method === "GET" && req.query && req.query.test) {
    const t = await elevenlabs(key.trim(), "TX3LPaxmHKxFdv7VOQHJ", "Test");
    if (t.ok) return res.status(200).json({ ok: true, modell: t.modell, key: aussehen(key) });
    return res.status(200).json({ ok: false, status: t.status, detail: await grund(t), key: aussehen(key) });
  }
  if (req.method !== "POST") return res.status(405).end();
  if (process.env.APP_CODE && req.headers["x-app-code"] !== process.env.APP_CODE) return res.status(401).end();
  const body = typeof req.body === "string" ? JSON.parse(req.body || "{}") : (req.body || {});
  const text = String(body.text || "").slice(0, 2500);
  if (!text.trim()) return res.status(400).end();
  // Zwei Stimmen: männlich (Liam) und weiblich (Jessica)
  const ERLAUBT = ["TX3LPaxmHKxFdv7VOQHJ", "cgSgspJ2msm6clMCkdW9"];
  const voice = body.voice === "f" ? ERLAUBT[1] : body.voice === "m" ? ERLAUBT[0] : ERLAUBT.includes(body.voice) ? body.voice : (process.env.ELEVENLABS_VOICE_ID || "TX3LPaxmHKxFdv7VOQHJ");
  const r = await elevenlabs(key.trim(), voice, text, true);
  if (!r.ok) return res.status(502).json({ fehler: "tts", status: r.status, detail: await grund(r) });
  res.setHeader("Content-Type", "audio/mpeg");
  res.status(200).send(Buffer.from(await r.arrayBuffer()));
}

// Erst das ausdrucksstärkste Modell (v3), sonst das bewährte (multilingual v2). Etwas schneller und lebendiger eingestellt.
const MODELLE = [
  // Flash: startet am schnellsten (ca. 0,1 s Modellzeit), klingt trotzdem natürlich
  { model_id: "eleven_flash_v2_5", language_code: "de", voice_settings: { stability: 0.4, similarity_boost: 0.75, style: 0, use_speaker_boost: true, speed: 1.06 } },
  { model_id: "eleven_multilingual_v2", voice_settings: { stability: 0.35, similarity_boost: 0.75, style: 0.35, use_speaker_boost: true, speed: 1.08 } },
  { model_id: "eleven_v3", language_code: "de", voice_settings: { stability: 0.5, similarity_boost: 0.75, speed: 1.06 } },
];
let gutesModell = 0;
async function elevenlabs(key, voice, text, schnell) {
  let r;
  for (let i = gutesModell; i < MODELLE.length; i++) {
    r = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(voice)}`, {
      method: "POST",
      headers: { "xi-api-key": key, "Content-Type": "application/json", Accept: "audio/mpeg" },
      body: JSON.stringify({ text, ...MODELLE[i] }),
    });
    if (r.ok) { gutesModell = i; r.modell = MODELLE[i].model_id; return r; }
    if (![400, 404, 422].includes(r.status)) return r; // Schlüssel- oder Guthabenproblem: nicht weiter probieren
  }
  return r;
}
// Fehlermeldung von ElevenLabs lesbar machen (ohne den Schlüssel zu zeigen)
async function grund(r) {
  const t = await r.text().catch(() => "");
  try { const j = JSON.parse(t); const d = j.detail || j; return String(d.message || d.status || JSON.stringify(d)).slice(0, 300); } catch (e) { return t.slice(0, 300); }
}
// Nur Form des Schlüssels zeigen, nie den Schlüssel selbst
function aussehen(k) { const s = String(k); return { laenge: s.length, beginnt_mit_sk: s.trim().startsWith("sk_"), leerzeichen_oder_umbruch: /\s/.test(s.trim()) }; }
