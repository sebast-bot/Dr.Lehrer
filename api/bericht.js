// Bericht für den Vater (über Claude abrufbar): /api/bericht?t=<geheimer Schlüssel> (Speicher: Upstash)
import { createHash } from "node:crypto";
import { lies, speicherAktiv } from "./_lib/speicher.js";
const HASH = "f0b6aedc4343b512e0e92271853dee04727fe0b78910a4b0c02b72696d8381f5";
export default async function handler(req, res) {
  const t = String((req.query && req.query.t) || "");
  if (createHash("sha256").update(t).digest("hex") !== HASH) return res.status(401).json({ fehler: "nein" });
  if (!speicherAktiv()) return res.status(200).json({ fehler: "kein_speicher", hinweis: "Upstash Redis in Vercel unter Storage verbinden" });
  const n = Math.min(1000, Number(req.query.n) || 200);
  res.setHeader("Cache-Control", "no-store");
  return res.status(200).json(await lies(n));
}
