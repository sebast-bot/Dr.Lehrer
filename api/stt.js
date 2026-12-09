// Spracherkennung über ElevenLabs (Scribe): Die App nimmt auf, schickt die Aufnahme hierher, wir geben den Text zurück.
// Vorteil gegenüber der Handy-Erkennung: kein Piepen in Sprechpausen, klappt auch in Opera/Firefox.
export const config = { api: { bodyParser: false } };

export default async function handler(req, res) {
  const key = (process.env.ELEVENLABS_API_KEY || "").trim();
  if (!key) return res.status(404).json({ fehler: "aus" });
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
