// Vorlese-Stimme. Reihenfolge:
// 1. Microsoft Azure Speech (offiziell, 500.000 Zeichen/Monat gratis): AZURE_SPEECH_KEY + AZURE_SPEECH_REGION
// 2. ElevenLabs: ELEVENLABS_API_KEY
const AZURE = { m: "de-DE-FlorianMultilingualNeural", f: "de-DE-SeraphinaMultilingualNeural" };
// Falls eine Region die Multilingual-Stimmen nicht hat: normale deutsche Neural-Stimmen
const AZURE_ERSATZ = { m: "de-DE-ConradNeural", f: "de-DE-KatjaNeural" };
const azureAn = () => Boolean(process.env.AZURE_SPEECH_KEY && process.env.AZURE_SPEECH_REGION);
const esc = (t) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
async function azure(text, wer) {
  const a = await azureStimme(text, AZURE[wer] || AZURE.m); a.stimme = AZURE[wer] || AZURE.m;
  if (a.ok || a.status === 401 || a.status === 403 || a.status === 429) return a;
  const b = await azureStimme(text, AZURE_ERSATZ[wer] || AZURE_ERSATZ.m); b.stimme = AZURE_ERSATZ[wer] || AZURE_ERSATZ.m; return b;
}
function azureStimme(text, stimme) {
  const region = process.env.AZURE_SPEECH_REGION.trim().toLowerCase().replace(/\s+/g, "");
  return fetch(`https://${region}.tts.speech.microsoft.com/cognitiveservices/v1`, {
    method: "POST",
    headers: { "Ocp-Apim-Subscription-Key": process.env.AZURE_SPEECH_KEY.trim(), "Content-Type": "application/ssml+xml", "X-Microsoft-OutputFormat": "audio-24khz-48kbitrate-mono-mp3", "User-Agent": "fuchs-app" },
    body: `<speak version='1.0' xml:lang='de-DE'><voice name='${stimme}'><prosody rate='+6%'>${esc(text)}</prosody></voice></speak>`,
  });
}

export default async function handler(req, res) {
  const key = process.env.ELEVENLABS_API_KEY;
  if (!key && !azureAn()) return res.status(404).json({ fehler: "aus", detail: "Kein Stimmen-Schlüssel gesetzt" });
  // Kurzer Selbsttest ohne Zugangscode: /api/tts?test=1 (erzeugt nur ein Wort)
  if (req.method === "GET" && req.query && req.query.test) {
    const out = {};
    if (azureAn()) { const a = await azure("Test", "m"); out.azure = a.ok ? "ok " + a.stimme : a.status + " " + (await a.text().catch(() => "")).slice(0, 200); }
    if (key) { const t = await elevenlabs(key.trim(), "TX3LPaxmHKxFdv7VOQHJ", "Test"); out.elevenlabs = t.ok ? "ok " + t.modell : t.status + " " + (await grund(t)); }
    return res.status(200).json(out);
  }
  if (req.method !== "POST") return res.status(405).end();
  if (process.env.APP_CODE && req.headers["x-app-code"] !== process.env.APP_CODE) return res.status(401).end();
  const body = typeof req.body === "string" ? JSON.parse(req.body || "{}") : (req.body || {});
  const text = String(body.text || "").replace(/[\p{Extended_Pictographic}\u{FE0F}\u{200D}]/gu, "").slice(0, 2500);
  if (!text.trim()) return res.status(400).end();
  let fehler = null;
  if (azureAn()) {
    const a = await azure(text, body.voice === "f" ? "f" : "m");
    if (a.ok) { res.setHeader("Content-Type", "audio/mpeg"); res.setHeader("X-Stimme", "azure"); return res.status(200).send(Buffer.from(await a.arrayBuffer())); }
    fehler = { status: a.status, detail: "Azure: " + (await a.text().catch(() => "")).slice(0, 200) };
  }
  if (key) {
    // Zwei Stimmen: männlich (Liam) und weiblich (Jessica)
    const voice = body.voice === "f" ? "cgSgspJ2msm6clMCkdW9" : "TX3LPaxmHKxFdv7VOQHJ";
    const r = await elevenlabs(key.trim(), voice, text, true);
    if (r.ok) { res.setHeader("Content-Type", "audio/mpeg"); res.setHeader("X-Stimme", "elevenlabs"); return res.status(200).send(Buffer.from(await r.arrayBuffer())); }
    fehler = { status: r.status, detail: await grund(r) };
  }
  return res.status(502).json({ fehler: "tts", ...fehler });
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
