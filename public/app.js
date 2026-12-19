{
// ---------- Grundlagen ----------
const $ = (id) => document.getElementById(id);
const KEY = "fuchs-app-v1";
const ALT_KEY = "drlehrer-app-v1"; // alter Name, wird einmal übernommen
const log = $("log"), inp = $("inp"), sendBtn = $("send"), mic = $("mic"), main = $("main");
let foto = null; // Foto, das mit der nächsten Nachricht mitgeht
let state = { profil: {}, verlauf: [], log: [], code: "", eingerichtet: false };
let status = { code: false, stimme: false, bereit: true };
let busy = false;

function el(tag, cls, text) { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
function scroll() { main.scrollTop = main.scrollHeight; }
function save() { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {} }
function load() { try { if (!localStorage.getItem(KEY) && localStorage.getItem(ALT_KEY)) { localStorage.setItem(KEY, localStorage.getItem(ALT_KEY)); if (localStorage.getItem(ALT_KEY + "-srbroken")) localStorage.setItem(KEY + "-srbroken", "1"); } const s = JSON.parse(localStorage.getItem(KEY) || "null"); if (s && s.profil) state = { ...state, ...s }; } catch (e) {} }
function note(t) { const n = $("note"); n.textContent = t; n.hidden = !t; }
function hint(t, ms) { const h = $("hint"); h.textContent = t; h.hidden = false; if (ms) setTimeout(() => { h.hidden = true; }, ms); }

// ---------- Vorlesen ----------
let audioEl = null, deVoice = null, unlocked = false;
let deVoiceF = null;
let speakId = 0;
function pickVoice() {
  if (!("speechSynthesis" in window)) return;
  const vs = speechSynthesis.getVoices().filter((v) => /^de/i.test(v.lang));
  const MALE = /conrad|killian|florian|markus|yannick|martin|viktor|stefan|jonas|ralf|bernd|male|männlich|de-de-x-deb|de-de-x-deg/;
  const FEMALE = /katja|amala|seraphina|louisa|anna|petra|helena|hedda|vicki|female|weiblich|de-de-x-dea|de-de-x-nfh|google deutsch/;
  const base = (v) => { const n = (v.name + " " + v.voiceURI).toLowerCase(); return (/natural|neural|online|premium|enhanced|wavenet|network/.test(n) ? 10 : 0) + (v.localService === false ? 1 : 0); };
  const tag = (v) => (v.name + " " + v.voiceURI).toLowerCase();
  deVoice = [...vs].sort((a, b) => (base(b) + (MALE.test(tag(b)) ? 5 : FEMALE.test(tag(b)) ? -6 : 0)) - (base(a) + (MALE.test(tag(a)) ? 5 : FEMALE.test(tag(a)) ? -6 : 0)))[0] || null;
  deVoiceF = [...vs].sort((a, b) => (base(b) + (FEMALE.test(tag(b)) ? 5 : MALE.test(tag(b)) ? -6 : 0)) - (base(a) + (FEMALE.test(tag(a)) ? 5 : MALE.test(tag(a)) ? -6 : 0)))[0] || null;
}
if ("speechSynthesis" in window) { pickVoice(); speechSynthesis.onvoiceschanged = pickVoice; }
function unlockAudio() {
  if (unlocked) return; unlocked = true;
  try { audioEl = new Audio(); audioEl.src = "data:audio/mpeg;base64,SUQzBAAAAAAAI1RTU0UAAAAPAAADTGF2ZjU4Ljc2LjEwMAAAAAAAAAAAAAAA//tQxAADB8AhSmxhIIEVCSiJrDCQBTcu3UrAIwUdkRgQbFAZC1CQEwTJ9mjRvBA4UOLD8nKVOWfh+UlK3z/177OXrfOdKl7pyn3Xf//WreyTRUoAWgBgkOAGbZHBgG1OF6zM82DWbZaUmMBptgQhGjsyYqc9ae9XFz280948NMBWInljyzsNRFLPWdnZGWrddDsjK1unuSrVN9jJsK8KuQtQCtMBjCEtImISdNKJOopIpBFpNSMbIHCSRpRR5iakjTiyzLhchUUBwCgyKiweBv/7UsQbg8isVNoMPMjAAAA0gAAABEVFGmgqK////9bP/6XCykxBTUUzLjEwMKqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqq"; audioEl.play().catch(() => {}); } catch (e) {}
  try { if ("speechSynthesis" in window) { const u = new SpeechSynthesisUtterance(" "); u.volume = 0; speechSynthesis.speak(u); } } catch (e) {}
}
document.addEventListener("pointerdown", unlockAudio, { once: false, capture: true });

let lastVoice = "";
function voiceInfo(t) { lastVoice = t; const n = document.getElementById("voiceNote"); if (n && document.getElementById("dlgParents").open) n.textContent = "Gerade aktiv: " + t; }
function stopSpeaking() {
  speakId++; queue = [];
  try { if (audioEl) audioEl.pause(); } catch (e) {}
  try { if ("speechSynthesis" in window) speechSynthesis.cancel(); } catch (e) {}
}
// Vorlese-Warteschlange: Textstücke werden sofort bei ElevenLabs geholt und der Reihe nach abgespielt.
let queue = [], playing = false, ttsQuelle = "";
function ttsHol(t) {
  return fetch("/api/tts", { method: "POST", headers: { "Content-Type": "application/json", "x-app-code": state.code || "" }, body: JSON.stringify({ text: t, voice: state.stimme === "f" ? "f" : "m" }) })
    .then(async (r) => { if (r.ok) { ttsQuelle = r.headers.get("X-Stimme") || ttsQuelle; return URL.createObjectURL(await r.blob()); } const d = await r.json().catch(() => ({})); throw new Error((d.status || r.status) + (d.detail ? ": " + d.detail : "")); });
}
async function abspielen(id) {
  if (playing) return; playing = true;
  try {
    while (queue.length && id === speakId) {
      const job = queue.shift();
      let url;
      try { url = await job.p; } catch (e) {
        voiceInfo("Stimme antwortet nicht (" + e.message + ")");
        hint(/quota|credit|limit/i.test(e.message) ? "Vorlesen geht gerade nicht: Das Stimmen-Guthaben ist für diesen Monat aufgebraucht." : "Vorlesen klappt gerade nicht (" + e.message.slice(0, 120) + ").", 9000);
        continue;
      }
      if (id !== speakId) break;
      audioEl = audioEl || new Audio();
      audioEl.src = url;
      try { await audioEl.play(); voiceInfo((ttsQuelle === "azure" ? "Microsoft (" + (state.stimme === "f" ? "Seraphina" : "Florian") : "ElevenLabs (" + (state.stimme === "f" ? "Jessica" : "Liam")) + ")"); }
      catch (e) { voiceInfo("Abspielen blockiert: " + (e && e.name || e)); break; }
      await new Promise((ok) => { audioEl.onended = ok; audioEl.onpause = () => { if (id !== speakId) ok(); }; });
    }
  } finally { playing = false; if (queue.length && id !== speakId) abspielen(speakId); }
}
// Emojis (z.B. 🦊 am Ende) nicht vorlesen
function ohneEmoji(t) { return String(t || "").replace(/[\p{Extended_Pictographic}\u{1F3FB}-\u{1F3FF}\u{FE0F}\u{200D}]/gu, "").replace(/\s+([.,!?])/g, "$1").trim(); }
function sprichDazu(text) { // Stück an die laufende Ausgabe anhängen
  text = ohneEmoji(text); if (!text || !/[\p{L}\p{N}]/u.test(text)) return;
  if (status.stimme) { queue.push({ p: ttsHol(text) }); abspielen(speakId); return; }
  geraetStimme(text);
}
function speak(text) { stopSpeaking(); sprichDazu(text); }
function geraetStimme(text) {
  if (!("speechSynthesis" in window)) return;
  voiceInfo("Handy-Stimme (ElevenLabs-Schlüssel fehlt)");
  const u = new SpeechSynthesisUtterance(text);
  const v = state.stimme === "f" ? (deVoiceF || deVoice) : deVoice;
  u.lang = "de-DE"; if (v) u.voice = v;
  speechSynthesis.speak(u);
}

// ---------- Nachrichten anzeigen ----------
function addMe(text, bildUrl) {
  const d = el("div", "msg me");
  if (bildUrl) { const i = el("img", "bild"); i.src = bildUrl; i.alt = "Dein Foto"; d.append(i); }
  if (text) d.append(document.createTextNode(text));
  log.append(d); scroll();
}
function addDr(text, vorlesen) {
  const b = el("div", "msg dr"); b.append(document.createTextNode(text));
  const row = el("div", "row"), s = el("button", "say", "Vorlesen");
  s.type = "button"; s.onclick = () => speak(text); row.append(s); if (state.vorlesenErlaubt === true) b.append(row);
  log.append(b); scroll();
  if (vorlesen) speak(text);
}
// Fuchs zeigt Bilder: echte, frei nutzbare Bilder von Wikimedia Commons (keine erfundenen Adressen)
function ohneHtml(h) { const d = document.createElement("div"); d.innerHTML = String(h || ""); return (d.textContent || "").trim(); }
async function commonsBild(suche) {
  const u = "https://commons.wikimedia.org/w/api.php?action=query&format=json&origin=*&generator=search&gsrnamespace=6&gsrlimit=5"
    + "&gsrsearch=" + encodeURIComponent(suche)
    + "&prop=imageinfo&iiprop=url|mime|extmetadata&iiextmetadatafilter=Artist|LicenseShortName&iiurlwidth=900";
  const r = await fetch(u); if (!r.ok) return null;
  const j = await r.json(); const seiten = Object.values((j.query && j.query.pages) || {}).sort((a, b) => (a.index || 0) - (b.index || 0));
  for (const p of seiten) {
    const i = p.imageinfo && p.imageinfo[0]; if (!i || !(i.thumburl || i.url) || !/^image\//.test(i.mime || "image/")) continue;
    const m = i.extmetadata || {};
    return { src: i.thumburl || i.url, seite: i.descriptionurl, lizenz: m.LicenseShortName ? ohneHtml(m.LicenseShortName.value) : "", von: m.Artist ? ohneHtml(m.Artist.value).slice(0, 60) : "" };
  }
  return null;
}
async function addBilder(bilder) {
  for (const b of (bilder || []).slice(0, 3)) {
    if (!b || !b.suche) continue;
    const fig = el("figure", "bild"); log.append(fig); scroll();
    try {
      const x = await commonsBild(b.suche);
      if (!x) { fig.remove(); continue; }
      const img = el("img"); img.src = x.src; img.alt = b.titel || b.suche; img.loading = "lazy";
      img.onclick = () => window.open(x.seite || x.src, "_blank", "noopener");
      img.onload = scroll;
      const cap = el("figcaption");
      if (b.titel) cap.append(el("b", "", b.titel + " "));
      const q = el("a", "", "Quelle: Wikimedia Commons" + (x.von ? ", " + x.von : "") + (x.lizenz ? " (" + x.lizenz + ")" : ""));
      q.href = x.seite || x.src; q.target = "_blank"; q.rel = "noopener";
      cap.append(q); fig.append(img, cap);
    } catch { fig.remove(); }
  }
}
function addTips(tips) {
  for (const t of (tips || []).slice(0, 2)) {
    if (!t || !t.richtig) continue;
    const d = el("div", "tip");
    d.append(document.createTextNode("Wort-Tipp: ")); d.append(el("b", "", t.richtig));
    if (t.falsch) d.append(document.createTextNode(" (statt „" + t.falsch + "“)"));
    if (t.regel) d.append(document.createTextNode(" · " + t.regel));
    log.append(d);
  }
  scroll();
}
function addLinks(links) {
  const ok = (links || []).slice(0, 5);
  if (!ok.length) return;
  const d = el("div", "links");
  for (const l of ok) {
    const art = ["youtube", "web", "karte"].includes(l.wo) ? l.wo : "web";
    const pre = { youtube: "Video: ", web: "Web: ", karte: "Karte: " }[art];
    let href = "";
    if (typeof l.url === "string" && /^https:\/\//.test(l.url)) href = l.url;
    else if (typeof l.suche === "string" && l.suche.trim()) {
      const base = { youtube: "https://www.youtube.com/results?search_query=", web: "https://www.google.com/search?q=", karte: "https://www.google.com/maps/search/" }[art];
      href = base + encodeURIComponent(l.suche.trim());
    }
    if (!href) continue;
    const a = el("a", "lnk", pre + (l.titel || l.suche || "Link"));
    a.href = href; a.target = "_blank"; a.rel = "noopener";
    d.append(a);
  }
  if (d.childNodes.length) { log.append(d); scroll(); }
}
function renderWho() {
  const w = $("who"); w.textContent = ""; const p = state.profil || {};
  if (p.name) w.append(el("span", "tag y", p.name));
  if (p.klasse) w.append(el("span", "tag", "Klasse " + String(p.klasse).replace(/\D/g, "")));
}
function hero(parts) {
  const h = el("div", "hero");
  for (const [t, acc] of parts) h.append(acc ? el("em", "", t) : document.createTextNode(t));
  log.append(h); scroll();
}
function greet() {
  const p = state.profil;
  if (!state.verlauf.length) {
    hero([["Hallo " + (p.name || "du") + ", ich bin dein ", false], ["Teammate", true], [" für die Schule und für alles, was dich sonst noch interessiert. Erzähl mir, was ihr gerade in der Schule macht, und ich kann dir gerne helfen.", false]]);
  } else {
    const thema = p.themen && Object.entries(p.themen)[0];
    hero([["Hey " + (p.name || "") + ", ", false], ["schön, dass du wieder da bist.", true], [thema ? " Letztes Mal ging es um " + thema[1] + " in " + thema[0] + ". Weitermachen?" : " Was beschäftigt dich gerade?", false]]);
  }
}
function renderChat() {
  log.textContent = "";
  if (state.verlauf.length) {
    for (const m of state.verlauf.slice(-12)) m.role === "user" ? addMe(m.content) : addDr(m.content, false);
  }
  greet();
}

// ---------- Was Papa schon erzählt hat (Startwissen) ----------
const START = {
  name: "Mikosch", klasse: "5", bildungsgang: "Realschule", region: "Oberlausitz, Sachsen",
  elterninfo: "Er heißt Mikosch, 10/11 Jahre. Sprich ihn mit Mikosch an. Sein Spitzname ist Miki, den benutzt du aber erst, wenn er auf deine Frage ausdrücklich ja gesagt hat (fragen darfst du gern schon am ersten Tag); seine Antwort merkst du dir im Profil unter rufname. Er ist in Klasse 5 Oberschule in Sachsen, mitten im Schuljahr. Gute Realschul- bis mittlere Gymnasialempfehlung. Gut in Mathe, liest gut, stark in Erdkunde/Geografie (Länderkunde). Rechtschreibung ist seine Baustelle. Hat richtig Bock auf Englisch, Länder und Reisen (war schon in London, Paris, auf einem Roadtrip an der US-Ostküste und in vielen Teilen Deutschlands). Spielt Fußball, ist aktiv, offen, hat viele Freunde. Zockt GTA und The Last of Us (mit Papa), auf dem Handy Clash of Clans, Brawl Stars, vielleicht Clash Royale. Interessiert sich auch für Alltagsthemen wie Kochen und Geld fürs Hobby sparen. Sehr breit interessiert. Papa ist beruflich oft unterwegs.",
  interessen: ["Englisch", "Länder und Reisen", "Fußball", "Länderkunde und Geografie", "Mathe", "Schach und Brettspiele", "Gaming (GTA, The Last of Us)", "Clash of Clans", "Brawl Stars", "Kochen", "Geld und Sparen"],
  staerken: ["Mathe", "Lesen", "Erdkunde/Geografie"],
  ueben: ["Rechtschreibung"],
  orte: ["London", "Paris", "USA Ostküste (Roadtrip)", "viele Orte in Deutschland"],
};
function mitStart(p) {
  p = { ...(p || {}) };
  for (const [k, v] of Object.entries(START)) {
    if (Array.isArray(v)) p[k] = [...new Set([...(Array.isArray(p[k]) ? p[k] : []), ...v])];
    else if (!p[k]) p[k] = v;
  }
  return p;
}

// ---------- Einrichtung (einmalig, für Eltern) ----------
function showSetup() {
  const w = $("setupWrap"); w.textContent = ""; w.hidden = false; log.hidden = true; $("foot").hidden = true;
  const p = mitStart(state.profil);
  const f = el("form", "setup");
  f.append(el("h2", "", "Einrichtung"));
  f.append(el("small", "", "Ist schon mit dem ausgefüllt, was du erzählt hast. Einfach prüfen und speichern. Fuchs lernt danach im Gespräch von selbst dazu."));
  // Kein Passwort-/Autofill-Dialog von Chrome oder Google: alle Felder als "kein Login" markieren
  f.setAttribute("autocomplete", "off"); f.setAttribute("data-form-type", "other");
  const field = (label, node) => { f.append(el("label", "", label)); node.setAttribute("autocomplete", "off"); node.setAttribute("data-lpignore", "true"); node.setAttribute("data-form-type", "other"); f.append(node); return node; };
  let codeIn = null;
  if (status.code) { codeIn = field("Zugangscode", el("input")); codeIn.value = state.code || ""; codeIn.autocomplete = "off"; }
  const name = field("Vorname des Kindes", el("input")); name.value = p.name || "";
  const kl = field("Klasse", el("select"));
  for (const k of ["5", "6", "7", "8", "9", "10"]) { const o = el("option", "", k); o.value = k; kl.append(o); }
  kl.value = String(p.klasse || "5").replace(/\D/g, "") || "5";
  const weg = field("Bildungsweg (ab Klasse 7 wichtig)", el("select"));
  for (const [v, t] of [["Realschule", "Realschulabschluss"], ["Hauptschule", "Hauptschulabschluss"], ["unbekannt", "Weiß ich noch nicht"]]) { const o = el("option", "", t); o.value = v; weg.append(o); }
  weg.value = p.bildungsgang || "Realschule";
  const reg = field("Wohngegend (nur grob, z.B. Region oder nächste größere Stadt)", el("input")); reg.value = p.region || "";
  const info = field("Was soll Fuchs über dein Kind wissen? (Interessen, Stärken, woran es arbeitet)", el("textarea")); info.value = p.elterninfo || "";
  const err = el("p", "err"); err.hidden = true; f.append(err);
  const btn = el("button", "pri", "Speichern und loslegen"); btn.type = "submit"; f.append(btn);
  f.onsubmit = async (e) => {
    e.preventDefault();
    if (!name.value.trim()) { err.textContent = "Bitte einen Vornamen eingeben."; err.hidden = false; return; }
    if (codeIn) state.code = codeIn.value.trim();
    state.profil = { ...state.profil, name: name.value.trim(), klasse: kl.value, bildungsgang: weg.value, region: reg.value.trim(), elterninfo: info.value.trim() };
    state.eingerichtet = true; save();
    w.hidden = true; log.hidden = false; $("foot").hidden = false;
    renderWho(); renderChat();
  };
  w.append(f);
}

// ---------- Senden ----------
// Teilantwort aus dem noch unfertigen JSON herauslesen ("antwort": "...)
function teilAntwort(raw) {
  const m = raw.match(/"antwort"\s*:\s*"/); if (!m) return "";
  let out = "", i = m.index + m[0].length;
  for (; i < raw.length; i++) {
    const c = raw[i];
    if (c === "\\") { const n = raw[i + 1]; if (n === undefined) break; out += n === "n" ? "\n" : n === "t" ? " " : n === "u" ? "" : n; i++; continue; }
    if (c === '"') break;
    out += c;
  }
  return out;
}
async function ask(text, gesprochen) {
  text = (text || "").trim();
  const bild = foto; // Foto wird nur mit dieser einen Nachricht geschickt, nicht gespeichert
  if (busy || (!text && !bild)) return;
  if (!text) text = "Schau mal, ich hab dir ein Foto geschickt.";
  busy = true; sendBtn.disabled = true;
  stopSpeaking();
  addMe(text, bild && bild.url);
  fotoWeg();
  state.verlauf.push({ role: "user", content: bild ? "📷 (Foto) " + text : text });
  const w = el("div", "wait", "Fuchs denkt nach …"); log.append(w); scroll();
  const vorlesen = $("auto").checked;
  let live = null, gesprochenBis = 0;
  try {
    const r = await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-app-code": state.code || "" },
      body: JSON.stringify({ profil: state.profil, verlauf: state.verlauf.slice(-30), gesprochen: !!gesprochen, stream: true, bild: bild ? { typ: "image/jpeg", daten: bild.daten } : undefined }),
    });
    let data = {};
    if (r.ok && r.body && /ndjson/.test(r.headers.get("content-type") || "")) {
      const reader = r.body.getReader(), dec = new TextDecoder();
      let rest = "", raw = "";
      for (;;) {
        const { value, done } = await reader.read(); if (done) break;
        rest += dec.decode(value, { stream: true });
        let nl;
        while ((nl = rest.indexOf("\n")) >= 0) {
          const line = rest.slice(0, nl); rest = rest.slice(nl + 1);
          if (!line.trim()) continue;
          let ev; try { ev = JSON.parse(line); } catch { continue; }
          if (ev.reset) { raw = ""; }
          else if (ev.d) {
            raw += ev.d;
            const teil = teilAntwort(raw);
            if (teil) {
              if (!live) { w.remove(); live = el("div", "msg dr"); log.append(live); }
              live.textContent = teil; scroll();
              // Vorlesen satzweise starten, sobald ein Satz fertig ist
              if (vorlesen) {
                const offen = teil.slice(gesprochenBis);
                const m = offen.match(/^[\s\S]{30,}?[.!?:](?=\s)/);
                if (m) { sprichDazu(m[0]); gesprochenBis += m[0].length; }
              }
            }
          } else if (ev.fertig) data = ev.fertig;
          else if (ev.fehler) data = ev;
        }
      }
    } else {
      data = await r.json().catch(() => ({}));
      if (!r.ok && !data.fehler) data.fehler = r.status;
    }
    w.remove(); if (live) live.remove();
    if (data.fehler || !data.antwort) {
      state.verlauf.pop();
      const msg = {
        code: "Der Zugangscode stimmt nicht. Öffne unten die Eltern-Übersicht und dann die Einrichtung.",
        schluessel: "Der Schlüssel für Fuchs fehlt oder ist falsch. Das muss einmal in den Einstellungen eingetragen werden.",
        guthaben: "Das Guthaben für Fuchs ist aufgebraucht. Bitte bei Anthropic aufladen.",
        pause: "Kurze Verschnaufpause, versuch es gleich nochmal.",
      }[data.fehler] || data.meldung || "Da hat etwas nicht geklappt. Versuch es gleich nochmal. (Fehler: " + (data.fehler || "leer") + (data.detail ? " – " + data.detail : "") + ")";
      log.append(el("div", "wait", msg)); scroll();
      return;
    }
    const antwort = data.antwort;
    state.verlauf.push({ role: "assistant", content: antwort });
    if (data.profil && typeof data.profil === "object") {
      state.profil = { ...data.profil, name: state.profil.name, elterninfo: state.profil.elterninfo, region: data.profil.region || state.profil.region };
    }
    if (data.thema) {
      const last = state.log[state.log.length - 1];
      if (!last || last.t !== data.thema) state.log.push({ d: new Date().toLocaleDateString("de-DE"), t: data.thema });
      state.log = state.log.slice(-200);
    }
    state.verlauf = state.verlauf.slice(-80);
    addTips(data.tipps);
    addDr(antwort, false);
    if (vorlesen) { if (gesprochenBis) sprichDazu(antwort.slice(gesprochenBis)); else speak(antwort); }
    addLinks(data.links);
    addBilder(data.bilder);
    if (data.code && data.code.text) {
      const box = el("div", "code"), pre = el("pre", "", data.code.text);
      const kopie = el("button", "lnk", "Code kopieren"); kopie.type = "button";
      kopie.onclick = () => navigator.clipboard.writeText(data.code.text).then(() => { kopie.textContent = "Kopiert ✓"; }).catch(() => {});
      box.append(el("small", "", data.code.sprache === "lua" ? "Luau (Roblox Studio)" : data.code.sprache || "Code"), pre, kopie); log.append(box); scroll();
    }
    if (SPIELNAMEN[data.spiel]) {
      const sb = el("button", "lnk", SPIELNAMEN[data.spiel] + " öffnen");
      sb.onclick = () => spielbrett(data.spiel); const d = el("div", "links"); d.append(sb); log.append(d); scroll();
    }
    if (data.eingabe === "tippen") { hint("✍️ Fuchs möchte, dass du das diesmal tippst. Gute Übung für die Rechtschreibung!", 8000); setTimeout(() => inp.focus(), 300); }
    renderWho(); save();
  } catch (e) {
    w.remove(); if (live) live.remove(); state.verlauf.pop();
    log.append(el("div", "wait", "Keine Verbindung. Bist du online?")); scroll();
  } finally { busy = false; sendBtn.disabled = false; }
}

// ---------- Eingabefeld ----------
function grow() { inp.style.height = "auto"; inp.style.height = Math.min(inp.scrollHeight, 140) + "px"; swap(); }
function swap() { const has = inp.value.trim().length > 0 || !!foto; sendBtn.hidden = !has || rec.active; mic.hidden = has && !rec.active; }
inp.addEventListener("input", grow);
inp.addEventListener("keydown", (e) => { if (e.key === "Enter" && !e.shiftKey && window.matchMedia("(pointer:fine)").matches) { e.preventDefault(); $("form").requestSubmit(); } });
// ---------- Spielbrett (lädt erst, wenn es gebraucht wird) ----------
const SPIELNAMEN = { schach: "♟️ Schach", muehle: "⚪ Mühle", dame: "⛀ Dame", viergewinnt: "🔴 Vier gewinnt", sudoku: "🔢 Sudoku", woerter: "🔤 Wörter raten", laender: "🌍 Länderquiz", kopfrechnen: "⚡ Kopfrechen-Duell", schiffe: "🚢 Schiffe versenken" };
let spielLaedt = null;
function spielbrett(art) {
  if (window.Spielbrett) return window.Spielbrett.oeffnen(art);
  if (!spielLaedt) spielLaedt = new Promise((ok, fail) => { const sc = document.createElement("script"); sc.src = "/spiel.js?v=4"; sc.onload = ok; sc.onerror = fail; document.head.append(sc); });
  spielLaedt.then(() => window.Spielbrett.oeffnen(art)).catch(() => { spielLaedt = null; hint("Das Spielbrett konnte nicht laden. Bist du online?", 4000); });
}
window.fuchsFrage = (t) => ask(t, false);
// ---------- Foto ----------
// foto: { daten: base64 ohne Präfix, url: dataURL für die Vorschau }
function fotoWeg() { foto = null; $("foto").hidden = true; $("cam").classList.remove("has"); swap(); }
async function fotoVerkleinern(datei) {
  const url = URL.createObjectURL(datei);
  try {
    const img = await new Promise((ok, fail) => { const i = new Image(); i.onload = () => ok(i); i.onerror = fail; i.src = url; });
    const max = 1400, f = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
    const c = document.createElement("canvas"); c.width = Math.round(img.naturalWidth * f); c.height = Math.round(img.naturalHeight * f);
    c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
    const durl = c.toDataURL("image/jpeg", 0.8);
    return { url: durl, daten: durl.split(",")[1] };
  } finally { URL.revokeObjectURL(url); }
}
$("cam").onclick = () => { if (!busy && !rec.active) $("dlgFoto").showModal(); };
$("fNo").onclick = () => $("dlgFoto").close();
$("fGal").onclick = () => { $("dlgFoto").close(); $("camIn").click(); };
// Handy: Kamera-App direkt öffnen (capture). Computer: Webcam im Browser.
const istHandy = window.matchMedia("(pointer:coarse)").matches;
let camStream = null;
function camAus() { if (camStream) camStream.getTracks().forEach((t) => t.stop()); camStream = null; $("dlgCam").close(); }
$("fShot").onclick = async () => {
  $("dlgFoto").close();
  if (istHandy || !(navigator.mediaDevices && navigator.mediaDevices.getUserMedia)) { $("camShot").click(); return; }
  try {
    camStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment", width: { ideal: 1920 } } });
    $("camVid").srcObject = camStream; $("dlgCam").showModal();
  } catch { $("camShot").click(); }
};
$("camNo").onclick = camAus;
$("dlgCam").addEventListener("close", () => { if (camStream) camAus(); });
$("camGo").onclick = () => {
  const v = $("camVid"); if (!v.videoWidth) return;
  const f = Math.min(1, 1400 / Math.max(v.videoWidth, v.videoHeight));
  const c = document.createElement("canvas"); c.width = Math.round(v.videoWidth * f); c.height = Math.round(v.videoHeight * f);
  c.getContext("2d").drawImage(v, 0, 0, c.width, c.height);
  const durl = c.toDataURL("image/jpeg", 0.8); camAus();
  fotoDa({ url: durl, daten: durl.split(",")[1] });
};
function fotoDa(f) { foto = f; $("fotoImg").src = foto.url; $("foto").hidden = false; $("cam").classList.add("has"); swap(); }
for (const id of ["camIn", "camShot"]) $(id).onchange = async () => {
  const inp2 = $(id), d = inp2.files && inp2.files[0]; if (!d) return;
  try { fotoDa(await fotoVerkleinern(d)); }
  catch { fotoWeg(); hint("Das Foto konnte ich nicht öffnen. Versuch es nochmal.", 4000); }
  inp2.value = "";
};
$("fotoX").onclick = fotoWeg;
$("form").addEventListener("submit", (e) => { e.preventDefault(); const t = inp.value; const g = diktiert; diktiert = false; inp.value = ""; grow(); ask(t, g); });
$("chips").addEventListener("click", (e) => {
  const b = e.target.closest(".chip"); if (!b) return;
  if (b.dataset.spiel !== undefined) { spielbrett(b.dataset.spiel); return; }
  if (b.dataset.fill) { inp.value = b.dataset.fill; grow(); inp.focus(); inp.setSelectionRange(inp.value.length, inp.value.length); return; }
  ask(b.dataset.q);
});

// ---------- Sprechen wie bei WhatsApp ----------
// Gedrückt halten = aufnehmen, loslassen = senden, nach oben ziehen = feststellen, nach links ziehen = abbrechen.
const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
const UA = navigator.userAgent || "";
const IS_ANDROID = /Android/i.test(UA);
const IS_MOBILE = /Android|iPhone|iPad|iPod/i.test(UA);
// Opera (auch Opera GX), Firefox und Brave haben keine funktionierende eingebaute Spracherkennung
const SR_UNRELIABLE = /OPR\/|Opera|Firefox|FxiOS/i.test(UA) || (navigator.brave !== undefined);
function srBroken() { try { return localStorage.getItem(KEY + "-srbroken") === "1"; } catch (e) { return false; } }
function setSrBroken() { try { localStorage.setItem(KEY + "-srbroken", "1"); } catch (e) {} }
function noMicHint() {
  if (IS_MOBILE) hint("Hier klappt das Mikro der App leider nicht. Tippe ins Textfeld und nutze das Mikrofon auf deiner Handy-Tastatur.", 10000);
  else hint("In diesem Browser klappt das Mikro leider nicht. Tipp: Klick ins Textfeld und drück Windows-Taste + H, dann kannst du diktieren. Oder öffne Fuchs in Chrome oder Edge.", 14000);
  inp.focus();
}
const rec = { active: false, locked: false, startY: 0, startX: 0, text: "", interim: "", recog: null, timer: null, t0: 0, cancel: false };
const MIC_SVG = mic.innerHTML;
const SEND_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12l16-8-6 16-2-7z"/></svg>';
const DONE_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
function recUI(on) {
  mic.innerHTML = on && rec.locked ? DONE_SVG : MIC_SVG;
  $("rec").classList.toggle("on", on); inp.hidden = on; $("cam").hidden = on;
  $("lockhint").classList.toggle("on", on && !rec.locked);
  $("cancelB").classList.toggle("on", on && rec.locked);
  mic.classList.toggle("on", on && !rec.locked); mic.classList.toggle("locked", on && rec.locked);
  mic.setAttribute("aria-label", on && rec.locked ? "Fertig gesprochen" : "Tippen oder gedrückt halten zum Sprechen");
  if (on) { rec.t0 = Date.now(); clearInterval(rec.timer); rec.timer = setInterval(() => { const s = Math.floor((Date.now() - rec.t0) / 1000); $("recTime").textContent = Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0"); }, 250); }
  else { clearInterval(rec.timer); $("recTime").textContent = "0:00"; $("live").textContent = "Ich höre zu …"; }
  swap();
}
// Aufnahme über ElevenLabs: ohne Piepen, auch in Opera. Wird genutzt, wenn der ElevenLabs-Schlüssel da ist.
// Wenn die Erkennung über ElevenLabs einmal scheitert, für 12 Stunden gleich die Handy-Erkennung nehmen
let sttOff = (() => { try { return Date.now() - Number(localStorage.getItem(KEY + "-sttoff2") || 0) < 12 * 3600e3; } catch (e) { return false; } })();
function setSttOff() { sttOff = true; try { localStorage.setItem(KEY + "-sttoff2", String(Date.now())); } catch (e) {} }
const CAN_RECORD = !!(window.MediaRecorder && navigator.mediaDevices && navigator.mediaDevices.getUserMedia);
function startRecAudio() {
  stopSpeaking();
  rec.active = true; rec.locked = false; rec.cancel = false; rec.text = ""; rec.interim = ""; rec.audio = true; rec.chunks = [];
  $("live").textContent = "Ich höre zu …";
  if (navigator.vibrate) navigator.vibrate(30);
  recUI(true);
  navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } }).then((stream) => {
    if (!rec.active) { stream.getTracks().forEach((t) => t.stop()); return; }
    const typ = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4", "audio/ogg"].find((t) => MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(t)) || "";
    const mr = typ ? new MediaRecorder(stream, { mimeType: typ, audioBitsPerSecond: 32000 }) : new MediaRecorder(stream);
    rec.mr = mr; rec.stream = stream;
    mr.ondataavailable = (e) => { if (e.data && e.data.size) rec.chunks.push(e.data); };
    mr.start(250);
    rec.maxT = setTimeout(() => { if (rec.active) finishRec(); }, 170000);
  }).catch((err) => {
    rec.cancel = true; finishRec();
    const n = (err && err.name) || "";
    if (n === "NotAllowedError" || n === "SecurityError") hint("Das Mikro ist gesperrt. Tipp oben in der Adresszeile auf das Schloss und erlaube das Mikrofon. Wenn du Fuchs aus WhatsApp geöffnet hast: oben rechts auf die drei Punkte und „In Chrome öffnen“ bzw. „In Safari öffnen“.", 15000);
    else if (n === "NotFoundError") hint("Ich finde kein Mikrofon an diesem Gerät.", 8000);
    else hint("Das Mikro klappt hier gerade nicht (" + n + "). Öffne Fuchs am besten direkt in Chrome oder Safari. Bis dahin: ins Textfeld tippen und das Mikro der Tastatur nutzen.", 15000);
  });
  return true;
}
// Diktierter Text landet im Eingabefeld: dort kann man ihn verbessern und dann selbst mit dem Pfeil abschicken
let diktiert = false;
function insEingabefeld(t) {
  inp.value = (inp.value.trim() + " " + t).trim(); diktiert = true; grow();
  hint("Fertig. Prüf den Text, verbessere ihn, wenn du willst, und tipp dann auf den Pfeil zum Senden.", 7000);
}
function finishRecAudio() {
  clearTimeout(rec.maxT);
  const mr = rec.mr, stream = rec.stream, cancel = rec.cancel, dauer = Date.now() - rec.t0;
  rec.mr = null; rec.stream = null; rec.audio = false;
  recUI(false); $("hint").hidden = true;
  const done = async () => {
    if (stream) stream.getTracks().forEach((t) => t.stop());
    if (cancel) return;
    const blob = new Blob(rec.chunks, { type: (mr && mr.mimeType) || "audio/webm" });
    rec.chunks = [];
    if (dauer < 600 || blob.size < 1500) { hint("Mikro gedrückt halten, solange du sprichst, dann loslassen.", 4000); return; }
    hint("Ich schreibe auf, was du gesagt hast …");
    try {
      const r = await fetch("/api/stt", { method: "POST", headers: { "Content-Type": blob.type, "x-app-code": state.code || "" }, body: blob });
      const d = await r.json().catch(() => ({}));
      $("hint").hidden = true;
      if (r.ok) { if (d.text) insEingabefeld(d.text); else hint("Ich habe nichts verstanden. Sprich etwas näher am Handy.", 4000); return; }
      setSttOff(); // ab jetzt die Erkennung des Handys nehmen
      hint("Das hab ich leider nicht mitbekommen. Sprich es bitte nochmal, jetzt klappt es.", 8000);
    } catch (e) { hint("Keine Verbindung. Bist du online?", 5000); }
  };
  if (mr && mr.state !== "inactive") { mr.onstop = done; try { mr.stop(); } catch (e) { done(); } } else done();
}
const IS_MIBROWSER = /MiuiBrowser|XiaoMi\/Mint|HeyTapBrowser|SamsungBrowser\/[0-9]/i.test(UA) && !/SamsungBrowser/i.test(UA) || /MiuiBrowser/i.test(UA);
function startRec() {
  if (IS_MIBROWSER) { hint("Im Xiaomi-Browser klappt das Mikro oft nicht. Öffne Fuchs bitte in Chrome: Link kopieren, Chrome öffnen, oben einfügen. Tipp: In Chrome über die drei Punkte „Zum Startbildschirm hinzufügen“, dann hast du Fuchs wie eine App.", 16000); }
  if (status.stt && CAN_RECORD && !sttOff) return startRecAudio();
  if (status.stt && !CAN_RECORD) { hint("In diesem Fenster kann ich nicht aufnehmen. Wenn du Fuchs aus WhatsApp geöffnet hast: oben rechts auf die drei Punkte und „In Chrome öffnen“ bzw. „In Safari öffnen“. Oder ins Textfeld tippen und das Mikro der Tastatur nutzen.", 15000); return false; }
  if (!SR || SR_UNRELIABLE || srBroken()) { noMicHint(); return false; }
  stopSpeaking();
  rec.active = true; rec.locked = false; rec.cancel = false; rec.text = ""; rec.interim = "";
  const r = new SR(); rec.recog = r;
  r.lang = "de-DE"; r.continuous = !IS_ANDROID; // Android liefert im Dauer-Modus doppelte Wörter
  rec.restarts = 0; r.interimResults = true;
  r.onresult = (ev) => {
    let fin = "", tmp = "";
    for (let i = ev.resultIndex; i < ev.results.length; i++) { const t = ev.results[i][0].transcript; if (ev.results[i].isFinal) fin += t; else tmp += t; }
    if (fin) rec.text = (rec.text + " " + fin).trim();
    rec.interim = tmp;
    $("live").textContent = (rec.text + " " + tmp).trim() || "Ich höre zu …";
  };
  r.onerror = (ev) => {
    // "no-speech" (Stille) und "aborted" sind normal und werden ignoriert
    if (ev.error === "no-speech" || ev.error === "aborted") return;
    rec.cancel = true; rec.err = true; finishRec();
    if (ev.error === "not-allowed" || ev.error === "service-not-allowed") hint("Bitte erlaube Fuchs den Zugriff aufs Mikrofon (im Browser oder in den Handy-Einstellungen) und versuch es nochmal.", 10000);
    else if (ev.error === "audio-capture") hint("Ich finde kein Mikrofon. Ist eins angeschlossen und frei?", 8000);
    else { setSrBroken(); noMicHint(); }
  };
  r.onend = () => {
    // Manche Handys beenden die Erkennung nach einer Pause: weitermachen, solange aufgenommen wird
    // Android piept bei jedem Neustart der Erkennung: dort nicht neu starten, sondern das Gesagte direkt abschicken
    if (rec.active && rec.recog === r && IS_ANDROID) { finishRec(); return; }
    if (rec.active && rec.recog === r && rec.restarts++ < 40) { try { r.start(); } catch (e) {} }
  };
  try { r.start(); } catch (e) {}
  if (navigator.vibrate) navigator.vibrate(30);
  recUI(true);
  return true;
}
function finishRec() {
  if (!rec.active) return;
  rec.active = false;
  if (rec.audio) return finishRecAudio();
  const r = rec.recog; rec.recog = null;
  try { r && r.stop(); } catch (e) {}
  recUI(false); $("hint").hidden = true;
  // kurz warten, damit die letzten Worte noch ankommen
  setTimeout(() => {
    const t = (rec.text + " " + rec.interim).trim();
    if (!rec.cancel && t) insEingabefeld(t);
    else if (!rec.cancel && !t && Date.now() - rec.t0 > 1200) hint("Ich habe nichts verstanden. Halte das Mikro gedrückt, während du sprichst.", 4000);
    else if (!rec.cancel && !t) hint("Mikro gedrückt halten, solange du sprichst, dann loslassen.", 4000);
    rec.text = ""; rec.interim = "";
  }, 350);
}
mic.addEventListener("pointerdown", (e) => {
  if (inp.value.trim()) return;
  e.preventDefault();
  if (rec.active && rec.locked) { finishRec(); return; } // festgestellt: Tippen = senden
  rec.startY = e.clientY; rec.startX = e.clientX;
  try { mic.setPointerCapture(e.pointerId); } catch (err) {}
  startRec();
});
mic.addEventListener("pointermove", (e) => {
  if (!rec.active || rec.locked) return;
  if (rec.startY - e.clientY > 70) { rec.locked = true; if (navigator.vibrate) navigator.vibrate(20); recUI(true); hint("Festgestellt. Sprich in Ruhe, dann tipp auf den Knopf. Danach kannst du den Text prüfen und abschicken.", 5000); }
  else if (rec.startX - e.clientX > 110) { rec.cancel = true; finishRec(); $("hint").hidden = false; hint("Abgebrochen.", 2000); }
});
// Kurz tippen = Aufnahme läuft weiter (festgestellt), nochmal tippen = senden. Gedrückt halten = wie bei WhatsApp.
const release = () => {
  if (!rec.active || rec.locked) return;
  if (Date.now() - rec.t0 < 450) { rec.locked = true; recUI(true); hint("Ich höre zu, so lange du willst. Wenn du fertig bist, tipp nochmal auf den Knopf. Dann kannst du den Text prüfen und abschicken.", 6000); return; }
  finishRec();
};
mic.addEventListener("pointerup", release);
mic.addEventListener("pointercancel", release);
mic.addEventListener("contextmenu", (e) => e.preventDefault());
$("cancelB").onclick = () => { rec.cancel = true; finishRec(); };

// ---------- Eltern-Übersicht ----------
function renderOverview() {
  const ov = $("ov"); ov.textContent = ""; const p = state.profil || {};
  const block = (titel, items) => {
    items = (items || []).filter(Boolean); if (!items.length) return;
    ov.append(el("h3", "", titel)); const ul = el("ul");
    for (const i of items) ul.append(el("li", "", String(i))); ov.append(ul);
  };
  block("Interessen", p.interessen);
  block("Stärken", p.staerken);
  block("Woran er arbeitet", p.ueben);
  block("Aktuelle Schulthemen", Object.entries(p.themen || {}).map(([f, t]) => f + ": " + t));
  block("Selbsteinschätzungen", Object.entries(p.skalen || {}).map(([k, v]) => k + ": " + v));
  block("Klassenarbeiten", (p.arbeiten || []).map((a) => [a.datum, a.fach, a.thema].filter(Boolean).join(" ") + (a.erwartet ? ", erwartet: " + a.erwartet : "") + (a.note ? ", Note: " + a.note : "")));
  block("Termine", p.termine);
  block("Zum Wiederholen vorgemerkt", (p.wiederholen || []).map((w) => w.was + (w.faellig ? " (am " + w.faellig + ")" : "")));
  block("Schulbücher", Object.entries(p.schulbuecher || {}).map(([f, t]) => f + ": " + t));
  block("Ziele und Ideen", p.ziele);
  block("Orte, die er kennt", p.orte);
  block("Feedback von ihm zur App", p.feedback);
  if (p.notizen) block("Notizen von Fuchs", [p.notizen]);
  block("Letzte Gesprächsthemen", (state.log || []).slice(-30).reverse().map((x) => x.d + "  " + x.t));
  if (!ov.childNodes.length) ov.append(el("p", "", "Noch keine Gespräche. Sobald dein Kind mit Fuchs redet, erscheinen hier Themen und Interessen."));
}
function renderVoices() {
  const sel = $("voiceSel"); sel.textContent = "";
  for (const [v, t] of [["m", "Männlich"], ["f", "Weiblich"]]) { const o = el("option", "", t); o.value = v; sel.append(o); }
  sel.value = state.stimme === "f" ? "f" : "m";
  $("voiceNote").textContent = status.stimme ? (lastVoice ? "Gerade aktiv: " + lastVoice : "") : "Für eine sehr natürliche Stimme fehlt noch der ElevenLabs-Schlüssel. Bis dahin liest die beste Stimme des Geräts vor.";
}
$("voiceSel").onchange = () => { state.stimme = $("voiceSel").value; save(); };
$("voiceTry").onclick = () => { state.stimme = $("voiceSel").value; save(); speak("Hey, ich bin Fuchs. So klinge ich mit dieser Stimme. Worüber wollen wir heute reden?"); };
async function ladeEinst() {
  const n = $("einstNote"); n.textContent = "";
  try {
    const r = await fetch("/api/einstellungen", { headers: { "x-app-code": state.code || "" } });
    const e = await r.json(); if (!r.ok) throw 0;
    $("nAn").checked = !!e.nacht.an; $("nVon").value = e.nacht.von; $("nBis").value = e.nacht.bis; $("nWe").checked = e.nacht.wochenendeFrei !== false; $("lim").value = e.limit;
    n.textContent = "Heute verbraucht: ca. " + (e.heute || 0).toFixed(2).replace(".", ",") + " $" + (e.speicher ? "" : " (Server-Speicher fehlt, Einstellungen wirken nicht)");
  } catch { n.textContent = "Einstellungen konnten nicht geladen werden."; }
}
async function speichereEinst() {
  const n = $("einstNote");
  try {
    const r = await fetch("/api/einstellungen", { method: "POST", headers: { "Content-Type": "application/json", "x-app-code": state.code || "" }, body: JSON.stringify({ nacht: { an: $("nAn").checked, von: $("nVon").value, bis: $("nBis").value, wochenendeFrei: $("nWe").checked }, limit: Number(String($("lim").value).replace(",", ".")) }) });
    if (!r.ok) throw 0; n.textContent = "Gespeichert ✓";
  } catch { n.textContent = "Speichern hat nicht geklappt."; }
}
$("einstSave").onclick = speichereEinst;
function vorlesenUI() {
  const an = state.vorlesenErlaubt === true;
  $("autoL").style.display = an ? "" : "none"; $("vorlesenAn").checked = an;
  if (!an) $("auto").checked = false;
}
$("vorlesenAn").onchange = () => { state.vorlesenErlaubt = $("vorlesenAn").checked; $("auto").checked = state.vorlesenErlaubt; save(); vorlesenUI(); };
vorlesenUI();
$("parents").onclick = () => { renderOverview(); renderVoices(); ladeEinst(); $("dlgParents").showModal(); };
$("pOk").onclick = () => $("dlgParents").close();
$("editSetup").onclick = () => { $("dlgParents").close(); showSetup(); };
$("reset").onclick = () => $("dlgReset").showModal();
$("rNo").onclick = () => $("dlgReset").close();
$("rYes").onclick = () => {
  $("dlgReset").close();
  const keep = { name: state.profil.name, klasse: state.profil.klasse, bildungsgang: state.profil.bildungsgang, region: state.profil.region, elterninfo: state.profil.elterninfo };
  state = { ...state, profil: keep, verlauf: [], log: [] }; save(); renderWho(); renderChat();
};

// ---------- Start ----------
load();
// 17.12.: Papa hat das Vorlesen (Stimme Florian) für alle eingeschaltet, einmalig auf jedem Gerät
if (!state.vorlesenV2) { state.vorlesenErlaubt = true; state.vorlesenV2 = true; save(); $("auto").checked = true; }
vorlesenUI();
if ((state.startWissen || 0) < 2) {
  if (state.profil && /^Miko \(Mikosch\)/.test(state.profil.elterninfo || "")) state.profil.elterninfo = START.elterninfo;
  state.profil = mitStart(state.profil); state.startWissen = 2; save();
}
// 17.12.: "Miki" erst nach seinem Ja, alter Satz in der Elterninfo wird einmalig ersetzt
if (state.profil && /Sein Spitzname ist Miki: Frag ihn erst/.test(state.profil.elterninfo || "")) {
  state.profil.elterninfo = state.profil.elterninfo.replace(/Sein Spitzname ist Miki: Frag ihn erst[^.]*\./, "Sprich ihn mit Mikosch an. Sein Spitzname ist Miki, den benutzt du aber erst, wenn er auf deine Frage ausdrücklich ja gesagt hat (fragen darfst du gern schon am ersten Tag); seine Antwort merkst du dir im Profil unter rufname.");
  save();
}
renderWho();
fetch("/api/status").then((r) => r.json()).then((s) => { status = s; }).catch(() => {}).finally(() => {
  if (!status.bereit) note("Fuchs ist noch nicht fertig eingerichtet: Der Schlüssel fehlt noch.");
  if (!state.eingerichtet || (status.code && !state.code)) showSetup(); else renderChat();
});
if ("serviceWorker" in navigator) navigator.serviceWorker.register("/sw.js").catch(() => {});
}
