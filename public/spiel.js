// Spiel-Rahmen: ein Dialog für alle Spiele. Jedes Spiel liegt in /spiele/<id>.js und wird erst geladen,
// wenn es gewählt wird. Alles läuft im Browser (keine API-Kosten). "Mit Fuchs besprechen" schickt eine
// kurze Zusammenfassung in den Chat.
(function () {
  const $ = (id) => document.getElementById(id);
  const V = 3; // Cache-Version der Spiel-Dateien: bei Änderungen an /spiele/*.js hochzählen
  const LISTE = [
    ["schach", "♟️ Schach"], ["muehle", "⚪ Mühle"], ["dame", "⛀ Dame"], ["viergewinnt", "🔴 Vier gewinnt"],
    ["sudoku", "🔢 Sudoku"], ["woerter", "🔤 Wörter raten"], ["laender", "🌍 Länderquiz"],
    ["kopfrechnen", "⚡ Kopfrechen-Duell"], ["schiffe", "🚢 Schiffe versenken"],
  ];
  const SPEICHER = "fuchs-spiel-v2";
  const S = (() => { try { return JSON.parse(localStorage.getItem(SPEICHER)) || {}; } catch { return {}; } })();
  S.art = S.art || "schach"; S.stufe = S.stufe || "mittel"; S.daten = S.daten || {};
  const reg = {}, laedt = {};
  let aktiv = null;

  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  const speichern = () => localStorage.setItem(SPEICHER, JSON.stringify(S));
  // Hilfen, die alle Spiele benutzen
  const api = {
    el,
    get stufe() { return S.stufe; },
    daten: (id) => (S.daten[id] = S.daten[id] || {}),
    speichern,
    status: (t) => { $("spStatus").textContent = t; },
    info: (t) => { $("spZuege").textContent = t || ""; },
    brett: (cls) => { const b = $("spBrett"); b.textContent = ""; b.className = cls || ""; return b; },
    ende: (id, t) => { api.daten(id).ergebnis = t; speichern(); api.status(t + " Tipp: „Mit Fuchs besprechen“."); },
    zufall: (a) => a[Math.floor(Math.random() * a.length)],
    mischen: (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; },
    knopf: (text, fn, cls) => { const b = el("button", cls || "sp-k", text); b.type = "button"; b.onclick = fn; return b; },
    // Raster aus Knöpfen (für Brettspiele): zelle(r, c, knopf) gestaltet jedes Feld
    raster: (cls, zeilen, spalten, zelle, klick) => {
      const b = el("div", cls); api.brett().append(b); b.style.gridTemplateColumns = "repeat(" + spalten + ",1fr)"; b.style.gridTemplateRows = "repeat(" + zeilen + ",1fr)";
      for (let r = 0; r < zeilen; r++) for (let c = 0; c < spalten; c++) {
        const k = el("button", "fd"); k.type = "button"; zelle(r, c, k); k.onclick = () => klick(r, c); b.append(k);
      }
      return b;
    },
    // Minimax mit Alpha-Beta für Zwei-Personen-Spiele: zuege(s), zug(s, z) -> neuer Zustand, wert(s) aus Sicht von Fuchs
    besterZug: (s, tiefe, { zuege, zug, wert, fuchsDran }) => {
      const such = (x, t, a, b) => {
        const zs = zuege(x);
        if (t === 0 || !zs.length) return wert(x, zs.length === 0, t);
        if (fuchsDran(x)) { let m = -Infinity; for (const z of zs) { m = Math.max(m, such(zug(x, z), t - 1, a, b)); a = Math.max(a, m); if (a >= b) break; } return m; }
        let m = Infinity; for (const z of zs) { m = Math.min(m, such(zug(x, z), t - 1, a, b)); b = Math.min(b, m); if (a >= b) break; } return m;
      };
      let best = null, bw = -Infinity;
      for (const z of api.mischen(zuege(s))) { const w = such(zug(s, z), tiefe - 1, -Infinity, Infinity); if (w > bw) { bw = w; best = z; } }
      return best;
    },
  };
  window.Spiele = { neu: (id, def) => { reg[id] = def; } };

  async function holen(id) {
    if (!reg[id]) {
      laedt[id] = laedt[id] || new Promise((ok, fail) => { const sc = el("script"); sc.src = "/spiele/" + id + ".js?v=" + V; sc.onload = ok; sc.onerror = fail; document.head.append(sc); });
      try { await laedt[id]; } catch { delete laedt[id]; }
    }
    return reg[id];
  }
  async function start(neu) {
    const id = S.art;
    if (aktiv && aktiv.stop) aktiv.stop();
    $("spArt").value = id; $("spStufe").value = S.stufe;
    api.brett(); api.status("Lädt …"); api.info("");
    const spiel = await holen(id);
    if (!spiel) return api.status("Das Spiel konnte nicht laden. Bist du online?");
    if (S.art !== id) return; // inzwischen gewechselt
    aktiv = spiel;
    const sel = $("spOpt"), opts = spiel.optionen || [], d = api.daten(id);
    sel.hidden = !opts.length; sel.textContent = "";
    for (const [w, t] of opts) { const o = el("option", "", t); o.value = w; sel.append(o); }
    if (opts.length) sel.value = opts.some(([w]) => w === d.option) ? d.option : opts[0][0];
    $("spStufe").hidden = spiel.stufen === false;
    if (neu) for (const k of Object.keys(d)) if (k !== "option") delete d[k];
    d.option = sel.value;
    spiel.start(api, d);
  }
  function oeffnen(art) {
    const anderes = LISTE.some(([id]) => id === art) && art !== S.art;
    if (anderes) S.art = art;
    $("dlgSpiel").showModal();
    start(anderes);
  }
  for (const [id, name] of LISTE) { const o = el("option", "", name); o.value = id; $("spArt").append(o); }
  $("spArt").onchange = () => { S.art = $("spArt").value; speichern(); start(false); };
  $("spStufe").onchange = () => { S.stufe = $("spStufe").value; speichern(); start(true); };
  $("spOpt").onchange = () => { api.daten(S.art).option = $("spOpt").value; speichern(); start(true); };
  $("spNeu").onclick = () => start(true);
  const schliessen = () => { speichern(); if (aktiv && aktiv.stop) aktiv.stop(); $("dlgSpiel").close(); };
  $("spZu").onclick = schliessen;
  $("spFrag").onclick = () => {
    const t = aktiv && aktiv.bericht ? aktiv.bericht(api, api.daten(S.art)) : "";
    schliessen();
    if (t && window.fuchsFrage) window.fuchsFrage("[Spielbrett] " + t + " (Stufe " + S.stufe + ")");
  };
  window.Spielbrett = { oeffnen };
})();
