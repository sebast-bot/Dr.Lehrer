// Eltern-Einstellungen: Nachtpause und Tageslimit (gespeichert in Upstash Redis).
import { einstellungen, speichereEinstellungen, kostenHeute, speicherAktiv } from "./_lib/speicher.js";

const zeit = (t, d) => (/^([01]\d|2[0-3]):[0-5]\d$/.test(String(t || "")) ? t : d);

export default async function handler(req, res) {
  if (process.env.APP_CODE && req.headers["x-app-code"] !== process.env.APP_CODE) return res.status(401).json({ fehler: "code" });
  res.setHeader("Cache-Control", "no-store");
  if (req.method === "GET") {
    return res.status(200).json({ ...(await einstellungen()), heute: await kostenHeute(), speicher: speicherAktiv() });
  }
  if (req.method === "POST") {
    let b = {};
    try { b = typeof req.body === "string" ? JSON.parse(req.body || "{}") : (req.body || {}); } catch { b = {}; }
    const alt = await einstellungen();
    const n = b.nacht || {};
    const neu = {
      nacht: { an: typeof n.an === "boolean" ? n.an : alt.nacht.an, von: zeit(n.von, alt.nacht.von), bis: zeit(n.bis, alt.nacht.bis), wochenendeFrei: typeof n.wochenendeFrei === "boolean" ? n.wochenendeFrei : alt.nacht.wochenendeFrei },
      limit: Number.isFinite(Number(b.limit)) && Number(b.limit) >= 0 ? Math.min(50, Number(b.limit)) : alt.limit,
    };
    try { await speichereEinstellungen(neu); } catch { return res.status(500).json({ fehler: "speicher" }); }
    return res.status(200).json({ ...neu, heute: await kostenHeute() });
  }
  return res.status(405).json({ fehler: "methode" });
}
