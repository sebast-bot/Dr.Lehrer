// Spracherkennung über ElevenLabs (Scribe): Die App nimmt auf, schickt die Aufnahme hierher, wir geben den Text zurück.
// Vorteil gegenüber der Handy-Erkennung: kein Piepen in Sprechpausen, klappt auch in Opera/Firefox.
export const config = { api: { bodyParser: false } };

// 1. Microsoft Azure "Fast Transcription" (gleicher Schlüssel wie die Stimme Florian), 2. ElevenLabs als Ersatz
async function azureStt(buf, typ, endung) {
  const region = process.env.AZURE_SPEECH_REGION.trim().toLowerCase().replace(/\s+/g, "");
  const fd = new FormData();
  fd.append("audio", new Blob([buf], { type: typ }), "aufnahme." + endung);
  fd.append("definition", JSON.stringify({ locales: ["de-DE"], profanityFilterMode: "None" }));
  const r = await fetch(`https://${region}.api.cognitive.microsoft.com/speechtotext/transcriptions:transcribe?api-version=2024-11-15`, {
    method: "POST", headers: { "Ocp-Apim-Subscription-Key": process.env.AZURE_SPEECH_KEY.trim() }, body: fd,
  });
  if (!r.ok) return { ok: false, status: r.status, detail: "Azure: " + (await r.text().catch(() => "")).slice(0, 300) };
  const j = await r.json().catch(() => ({}));
  const text = (j.combinedPhrases || []).map((p) => p.text).join(" ").trim();
  return { ok: true, text };
}
export const azureSttAn = () => Boolean(process.env.AZURE_SPEECH_KEY && process.env.AZURE_SPEECH_REGION);

export default async function handler(req, res) {
  const key = (process.env.ELEVENLABS_API_KEY || "").trim();
  if (!key && !azureSttAn()) return res.status(404).json({ fehler: "aus" });
  // Selbsttest ohne Zugangscode: /api/stt?test=1 schickt 1 Sekunde Stille an Azure
  if (req.method === "GET" && req.query && req.query.test) {
    if (!azureSttAn()) return res.status(200).json({ azure: "aus" });
    const n = 16000, b = Buffer.alloc(44 + n * 2);
    b.write("RIFF", 0); b.writeUInt32LE(36 + n * 2, 4); b.write("WAVEfmt ", 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22);
    b.writeUInt32LE(16000, 24); b.writeUInt32LE(32000, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write("data", 36); b.writeUInt32LE(n * 2, 40);
    const a = await azureStt(b, "audio/wav", "wav");
    return res.status(200).json({ azure: a.ok ? "ok" : a.status + " " + a.detail });
  }
  if (req.method !== "POST") return res.status(405).end();
  if (process.env.APP_CODE && req.headers["x-app-code"] !== process.env.APP_CODE) return res.status(401).json({ fehler: "code" });
  let buf;
  if (Buffer.isBuffer(req.body)) buf = req.body;
  else { const parts = []; for await (const c of req) parts.push(c); buf = Buffer.concat(parts); }
  if (!buf.length) return res.status(400).json({ fehler: "leer" });
  if (buf.length > 4_000_000) return res.status(413).json({ fehler: "zu_lang" });
  const typ = String(req.headers["content-type"] || "audio/webm").split(";")[0];
  const endung = typ.includes("mp4") ? "m4a" : typ.includes("ogg") ? "ogg" : "webm";
  let letzter = null;
  if (azureSttAn()) {
    const a = await azureStt(buf, typ, endung);
    if (a.ok) return res.status(200).json({ text: a.text, quelle: "azure" });
    letzter = a;
    if (!key) return res.status(502).json({ fehler: "stt", ...letzter });
  }
  for (const model of ["scribe_v2", "scribe_v1"]) {
    const fd = new FormData();
    fd.append("model_id", model);
    fd.append("language_code", "deu");
    fd.append("tag_audio_events", "false");
    fd.append("file", new Blob([buf], { type: typ }), "aufnahme." + endung);
    const r = await fetch("https://api.elevenlabs.io/v1/speech-to-text", { method: "POST", headers: { "xi-api-key": key }, body: fd });
    if (r.ok) { const j = await r.json().catch(() => ({})); return res.status(200).json({ text: String(j.text || "").trim() }); }
    letzter = { status: r.status, detail: (await r.text().catch(() => "")).slice(0, 300) };
    if (r.status !== 400 && r.status !== 422) break; // nur bei unbekanntem Modell das nächste probieren
  }
  return res.status(502).json({ fehler: "stt", ...letzter });
}
