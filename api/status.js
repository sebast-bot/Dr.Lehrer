// Sagt der App, ob ein Zugangscode nötig ist, ob die gute Stimme aktiv ist und ob die Spracherkennung über ElevenLabs läuft.
// Die ElevenLabs-Spracherkennung wird nur gemeldet, wenn das Guthaben dort noch reicht. Sonst nimmt die App
// gleich die Erkennung des Handys, statt beim ersten Sprechen einen Fehler zu zeigen.
async function elevenNochGuthaben(key) {
  try {
    const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), 1500);
    const r = await fetch("https://api.elevenlabs.io/v1/user/subscription", { headers: { "xi-api-key": key }, signal: ctl.signal });
    clearTimeout(t);
    if (r.status === 401 || r.status === 403) return false;
    if (!r.ok) return true; // im Zweifel versuchen
    const s = await r.json();
    if (typeof s.character_count === "number" && typeof s.character_limit === "number") return s.character_count < s.character_limit - 200;
    return true;
  } catch { return true; }
}
export default async function handler(req, res) {
  const azure = Boolean(process.env.AZURE_SPEECH_KEY && process.env.AZURE_SPEECH_REGION);
  const el = (process.env.ELEVENLABS_API_KEY || "").trim();
  const stt = azure || (el ? await elevenNochGuthaben(el) : false);
  res.setHeader("Cache-Control", "no-store");
  res.status(200).json({ code: Boolean(process.env.APP_CODE), stimme: azure || Boolean(el), stt, bereit: /^sk-ant-\S+$/.test((process.env.ANTHROPIC_API_KEY || "").trim()) });
}
