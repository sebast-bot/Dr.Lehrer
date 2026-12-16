// Optionaler Server-Speicher (Upstash Redis über die Vercel-Integration).
// Aktiv nur, wenn KV_REST_API_URL und KV_REST_API_TOKEN gesetzt sind (oder UPSTASH_REDIS_REST_URL/_TOKEN).
const URL_ = () => process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
const TOK = () => process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
export const speicherAktiv = () => Boolean(URL_() && TOK());

// Einmalige Umstellung der alten Schlüssel "fuchs:*" auf "fuchs:*" (Umbenennung in Fuchs-App)
let umgestellt = null;
async function umstellen() {
  for (const k of ["log", "profil", "einstellungen"]) {
    try { await roh("RENAMENX", "fuchs:" + k, "fuchs:" + k); } catch (e) { /* alter Schlüssel fehlt oder neuer existiert schon */ }
  }
}
async function cmd(...args) {
  if (!umgestellt) umgestellt = umstellen();
  await umgestellt;
  return roh(...args);
}
async function roh(...args) {
  const r = await fetch(URL_(), { method: "POST", headers: { Authorization: `Bearer ${TOK()}`, "Content-Type": "application/json" }, body: JSON.stringify(args) });
  if (!r.ok) throw new Error("speicher " + r.status);
  return (await r.json()).result;
}

// Ein Gesprächsschritt: Datum, Thema, Frage, Antwort (gekürzt) + aktuelles Profil
export async function merke(eintrag, profil) {
  if (!speicherAktiv()) return;
  try {
    await cmd("LPUSH", "fuchs:log", JSON.stringify(eintrag));
    await cmd("LTRIM", "fuchs:log", "0", "999");
    if (profil) await cmd("SET", "fuchs:profil", JSON.stringify(profil));
  } catch (e) { console.error(e.message); }
}

export async function lies(n = 200) {
  let log = (await cmd("LRANGE", "fuchs:log", "0", String(n - 1))) || [];
  if (log.length < n) log = log.concat((await cmd("LRANGE", "drl:log", "0", String(n - 1 - log.length))) || []);
  const profil = (await cmd("GET", "fuchs:profil")) || (await cmd("GET", "drl:profil"));
  return { profil: profil ? JSON.parse(profil) : null, verlauf: log.map((x) => { try { return JSON.parse(x); } catch { return x; } }) };
}

// ---------- Einstellungen (Schlafens-Erinnerung, Tageslimit) und Tageskosten ----------
export const STANDARD = { nacht: { an: true, von: "21:00", bis: "06:00", wochenendeFrei: true }, limit: 0 };
export const tagBerlin = () => new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Berlin" });

export async function einstellungen() {
  if (!speicherAktiv()) return STANDARD;
  try {
    const e = await cmd("GET", "fuchs:einstellungen");
    const x = e ? JSON.parse(e) : {};
    return { nacht: { ...STANDARD.nacht, ...(x.nacht || {}) }, limit: typeof x.limit === "number" ? x.limit : STANDARD.limit };
  } catch (e) { console.error(e.message); return STANDARD; }
}
export async function speichereEinstellungen(e) {
  if (!speicherAktiv()) throw new Error("kein speicher");
  await cmd("SET", "fuchs:einstellungen", JSON.stringify(e));
}
export async function kostenHeute() {
  if (!speicherAktiv()) return 0;
  try { return Number(await cmd("GET", "fuchs:kosten:" + tagBerlin())) || 0; } catch { return 0; }
}
export async function addKosten(usd) {
  if (!speicherAktiv() || !(usd > 0)) return;
  try {
    const k = "fuchs:kosten:" + tagBerlin();
    await cmd("INCRBYFLOAT", k, String(usd.toFixed(6)));
    await cmd("EXPIRE", k, String(60 * 60 * 24 * 40));
  } catch (e) { console.error(e.message); }
}
