// Spielbrett für Schach und Mühle. Regeln werden hier geprüft (Schach: chess.js, Mühle: eigene Regeln),
// Gegner: Schach = Stockfish (lokal im Handy, kostet nichts), Mühle = eigene kleine Spiel-KI.
(function () {
  const $ = (id) => document.getElementById(id);
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  const SPEICHER = "fuchs-spiel-v1";
  let S = laden() || { art: "schach", stufe: "mittel", farbe: "w" };
  let Chess = null, schach = null, engine = null, denkt = false, auswahl = null, letzter = null;
  let muehle = null, mAuswahl = null, mLetzter = [];

  function laden() { try { return JSON.parse(localStorage.getItem(SPEICHER) || "null"); } catch { return null; } }
  function sichern() {
    if (schach) S.fen = schach.fen(), S.pgn = schach.pgn();
    if (muehle) S.muehle = muehle;
    localStorage.setItem(SPEICHER, JSON.stringify(S));
  }
  function status(t) { $("spStatus").textContent = t; }

  // ---------- Schach ----------
  const FIG = { wk: "♔", wq: "♕", wr: "♖", wb: "♗", wn: "♘", wp: "♙", bk: "♚", bq: "♛", br: "♜", bb: "♝", bn: "♞", bp: "♟" };
  const STUFE_SF = { leicht: { skill: 0, zeit: 250, tiefe: 2 }, mittel: { skill: 5, zeit: 500, tiefe: 6 }, stark: { skill: 12, zeit: 900, tiefe: 12 } };
  async function schachStart(neu) {
    if (!Chess) Chess = (await import("/vendor/chess.js")).Chess;
    schach = new Chess();
    if (!neu && S.pgn) { try { schach.loadPgn(S.pgn); } catch { schach = new Chess(); } }
    auswahl = null; letzter = null;
    const h = schach.history({ verbose: true }); if (h.length) letzter = h[h.length - 1];
    if (!engine) {
      try {
        engine = new Worker("/vendor/stockfish.js");
        engine.onmessage = (e) => { const m = /^bestmove (\S+)/.exec(String(e.data || "")); if (m) fuchsZugSchach(m[1]); };
        engine.postMessage("uci"); engine.postMessage("isready");
      } catch { engine = null; }
    }
    schachMalen(); schachWeiter();
  }
  function schachWeiter() {
    sichern();
    if (schach.isGameOver()) return schachEnde();
    if (schach.turn() !== S.farbe) fuchsDenktSchach();
    else status((schach.inCheck() ? "Schach! " : "") + "Du bist dran.");
  }
  function fuchsDenktSchach() {
    if (!engine) return status("Der Schach-Gegner konnte nicht starten. Lad die Seite neu.");
    denkt = true; status("Fuchs überlegt …");
    const st = STUFE_SF[S.stufe] || STUFE_SF.mittel;
    engine.postMessage("ucinewgame");
    engine.postMessage("setoption name Skill Level value " + st.skill);
    engine.postMessage("position fen " + schach.fen());
    engine.postMessage("go depth " + st.tiefe + " movetime " + st.zeit);
  }
  function fuchsZugSchach(uci) {
    denkt = false;
    if (!schach || schach.turn() === S.farbe || uci === "(none)") return;
    try { letzter = schach.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] || "q" }); } catch { return; }
    schachMalen(); schachWeiter();
  }
  function schachEnde() {
    let t = "Unentschieden.";
    if (schach.isCheckmate()) t = schach.turn() === S.farbe ? "Schachmatt, Fuchs gewinnt." : "Schachmatt! Du hast gewonnen!";
    else if (schach.isStalemate()) t = "Patt, unentschieden.";
    else if (schach.isThreefoldRepetition()) t = "Dreimal dieselbe Stellung, unentschieden.";
    S.ergebnis = t; status(t + " Tipp: „Mit Fuchs besprechen“.");
  }
  function schachMalen() {
    const b = $("spBrett"); b.textContent = ""; b.className = "sp-schach";
    const brett = schach.board(); const ziele = new Set();
    if (auswahl) for (const m of schach.moves({ square: auswahl, verbose: true })) ziele.add(m.to);
    const reihen = S.farbe === "w" ? [0, 1, 2, 3, 4, 5, 6, 7] : [7, 6, 5, 4, 3, 2, 1, 0];
    for (const r of reihen) for (const c of (S.farbe === "w" ? [0, 1, 2, 3, 4, 5, 6, 7] : [7, 6, 5, 4, 3, 2, 1, 0])) {
      const feld = "abcdefgh"[c] + (8 - r), f = brett[r][c];
      const d = el("button", "fd " + ((r + c) % 2 ? "dk" : "hl"));
      d.type = "button"; d.setAttribute("aria-label", feld + (f ? " " + f.color + f.type : ""));
      if (f) { const s = el("span", "fg " + f.color, FIG[f.color + f.type] + "\uFE0E"); d.append(s); }
      if (feld === auswahl) d.classList.add("aw");
      if (ziele.has(feld)) d.classList.add(f ? "ziel schlag" : "ziel");
      if (letzter && (feld === letzter.from || feld === letzter.to)) d.classList.add("lz");
      if (c === (S.farbe === "w" ? 0 : 7)) d.append(el("i", "ko kr", String(8 - r)));
      if (r === (S.farbe === "w" ? 7 : 0)) d.append(el("i", "ko kc", "abcdefgh"[c]));
      d.onclick = () => schachTipp(feld);
      b.append(d);
    }
    const h = schach.history(); let z = "";
    for (let i = 0; i < h.length; i += 2) z += (i / 2 + 1) + ". " + h[i] + (h[i + 1] ? " " + h[i + 1] : "") + "  ";
    $("spZuege").textContent = z ? z.replace(/[NBRQ]/g, (x) => ({ N: "S", B: "L", R: "T", Q: "D" })[x]) : "Noch keine Züge.";
  }
  function schachTipp(feld) {
    if (denkt || schach.isGameOver() || schach.turn() !== S.farbe) return;
    const f = schach.get(feld);
    if (auswahl) {
      const m = schach.moves({ square: auswahl, verbose: true }).find((x) => x.to === feld);
      if (m) { letzter = schach.move({ from: auswahl, to: feld, promotion: "q" }); auswahl = null; schachMalen(); return schachWeiter(); }
    }
    auswahl = f && f.color === S.farbe ? feld : null;
    if (f && f.color === S.farbe && !schach.moves({ square: feld }).length) status("Diese Figur kann gerade nicht ziehen.");
    schachMalen();
  }

  // ---------- Mühle ----------
  const POS = [[0,0],[3,0],[6,0],[1,1],[3,1],[5,1],[2,2],[3,2],[4,2],[0,3],[1,3],[2,3],[4,3],[5,3],[6,3],[2,4],[3,4],[4,4],[1,5],[3,5],[5,5],[0,6],[3,6],[6,6]];
  const NB = [[1,9],[0,2,4],[1,14],[4,10],[1,3,5,7],[4,13],[7,11],[4,6,8],[7,12],[0,10,21],[3,9,11,18],[6,10,15],[8,13,17],[5,12,14,20],[2,13,23],[11,16],[15,17,19],[12,16],[10,19],[16,18,20,22],[13,19],[9,22],[19,21,23],[14,22]];
  const MILLS = [[0,1,2],[3,4,5],[6,7,8],[9,10,11],[12,13,14],[15,16,17],[18,19,20],[21,22,23],[0,9,21],[3,10,18],[6,11,15],[1,4,7],[16,19,22],[8,12,17],[5,13,20],[2,14,23]];
  const ICH = 1, FUCHS = 2;
  const neuMuehle = () => ({ b: Array(24).fill(0), hand: [0, 9, 9], dran: ICH, nehmen: false, zuege: 0, ohneSchlag: 0 });
  const steine = (m, p) => m.b.filter((x) => x === p).length;
  const inMuehle = (b, i, p) => MILLS.some((ml) => ml.includes(i) && ml.every((j) => b[j] === p));
  function nehmbar(m, gegner) {
    const alle = []; const frei = [];
    for (let i = 0; i < 24; i++) if (m.b[i] === gegner) { alle.push(i); if (!inMuehle(m.b, i, gegner)) frei.push(i); }
    return frei.length ? frei : alle;
  }
  function zuegeM(m, p) { // [{von, nach}] ohne Schlagen
    const out = [];
    if (m.hand[p] > 0) { for (let i = 0; i < 24; i++) if (!m.b[i]) out.push({ von: -1, nach: i }); return out; }
    const fliegen = steine(m, p) === 3;
    for (let i = 0; i < 24; i++) if (m.b[i] === p) for (const j of (fliegen ? [...Array(24).keys()] : NB[i])) if (!m.b[j]) out.push({ von: i, nach: j });
    return out;
  }
  function vollZuege(m, p) { // inkl. Schlagen als ein Zug
    const out = [];
    for (const z of zuegeM(m, p)) {
      const b2 = m.b.slice(); if (z.von >= 0) b2[z.von] = 0; b2[z.nach] = p;
      if (inMuehle(b2, z.nach, p)) for (const r of nehmbar({ b: b2 }, 3 - p)) out.push({ ...z, weg: r });
      else out.push({ ...z, weg: -1 });
    }
    return out;
  }
  function ausfuehren(m, z, p) {
    const n = { b: m.b.slice(), hand: m.hand.slice(), dran: 3 - p, nehmen: false, zuege: m.zuege + 1, ohneSchlag: m.ohneSchlag + 1 };
    if (z.von < 0) n.hand[p]--; else n.b[z.von] = 0;
    n.b[z.nach] = p;
    if (z.weg >= 0) { n.b[z.weg] = 0; n.ohneSchlag = 0; }
    return n;
  }
  function verloren(m, p) { return (m.hand[p] === 0 && steine(m, p) < 3) || zuegeM(m, p).length === 0; }
  function bewertung(m) {
    const s = (p) => steine(m, p) + m.hand[p];
    let w = (s(FUCHS) - s(ICH)) * 100;
    w += (zuegeM(m, FUCHS).length - zuegeM(m, ICH).length) * 3;
    for (const ml of MILLS) { const f = ml.filter((j) => m.b[j] === FUCHS).length, i = ml.filter((j) => m.b[j] === ICH).length;
      if (f === 2 && i === 0) w += 12; if (i === 2 && f === 0) w -= 12; if (f === 3) w += 20; if (i === 3) w -= 20; }
    return w;
  }
  function suche(m, tiefe, a, b, p) {
    if (verloren(m, p)) return p === FUCHS ? -100000 - tiefe : 100000 + tiefe;
    if (tiefe === 0 || m.ohneSchlag > 60) return bewertung(m);
    const zs = vollZuege(m, p); zs.sort((x, y) => (y.weg >= 0) - (x.weg >= 0));
    if (p === FUCHS) { let best = -Infinity; for (const z of zs) { best = Math.max(best, suche(ausfuehren(m, z, p), tiefe - 1, a, b, ICH)); a = Math.max(a, best); if (a >= b) break; } return best; }
    let best = Infinity; for (const z of zs) { best = Math.min(best, suche(ausfuehren(m, z, p), tiefe - 1, a, b, FUCHS)); b = Math.min(b, best); if (a >= b) break; } return best;
  }
  function fuchsZugMuehle() {
    denkt = true; status("Fuchs überlegt …");
    setTimeout(() => {
      const tiefe = { leicht: 1, mittel: 3, stark: 4 }[S.stufe] || 3;
      const zs = vollZuege(muehle, FUCHS); let best = null, bw = -Infinity;
      for (const z of zs) { let w = suche(ausfuehren(muehle, z, FUCHS), tiefe - 1, -Infinity, Infinity, ICH) + Math.random() * (S.stufe === "leicht" ? 60 : 4); if (w > bw) { bw = w; best = z; } }
      denkt = false; if (!best) return muehleWeiter();
      muehle = ausfuehren(muehle, best, FUCHS); mLetzter = [best.von, best.nach].filter((x) => x >= 0);
      if (best.weg >= 0) status("Mühle! Fuchs nimmt dir einen Stein.");
      muehleMalen(); setTimeout(muehleWeiter, best.weg >= 0 ? 900 : 0);
    }, 60);
  }
  function muehleWeiter() {
    sichern();
    if (verloren(muehle, ICH)) { S.ergebnis = "Fuchs gewinnt die Mühle-Partie."; return status(S.ergebnis + " Tipp: „Mit Fuchs besprechen“."); }
    if (verloren(muehle, FUCHS)) { S.ergebnis = "Du hast gewonnen!"; return status(S.ergebnis + " Tipp: „Mit Fuchs besprechen“."); }
    if (muehle.ohneSchlag > 60) { S.ergebnis = "Unentschieden (lange nichts passiert)."; return status(S.ergebnis); }
    if (muehle.dran === FUCHS) return fuchsZugMuehle();
    if (muehle.nehmen) return status("Mühle! Tipp einen Stein von Fuchs an, um ihn wegzunehmen.");
    const ph = muehle.hand[ICH] > 0 ? "Setz einen Stein (" + muehle.hand[ICH] + " übrig)." : steine(muehle, ICH) === 3 ? "Du darfst springen: Stein antippen, dann ein freies Feld." : "Zieh einen Stein auf ein freies Nachbarfeld.";
    status("Du bist dran. " + ph);
  }
  function muehleTipp(i) {
    if (denkt || muehle.dran !== ICH || S.ergebnis) return;
    const m = muehle;
    if (m.nehmen) {
      if (!nehmbar(m, FUCHS).includes(i)) return status("Den darfst du nicht nehmen (Steine in einer Mühle sind geschützt, außer es gibt keine anderen).");
      m.b[i] = 0; m.nehmen = false; m.dran = FUCHS; m.ohneSchlag = 0; mLetzter = [];
      muehleMalen(); return muehleWeiter();
    }
    let z = null;
    if (m.hand[ICH] > 0) { if (!m.b[i]) z = { von: -1, nach: i }; }
    else if (m.b[i] === ICH) { mAuswahl = i; muehleMalen(); return; }
    else if (mAuswahl != null && !m.b[i]) z = zuegeM(m, ICH).find((x) => x.von === mAuswahl && x.nach === i) || null;
    if (!z) return status(m.hand[ICH] > 0 ? "Setz deinen Stein auf ein freies Feld." : "Da kannst du nicht hin. Erst einen eigenen Stein antippen.");
    const n = ausfuehren(m, { ...z, weg: -1 }, ICH); mAuswahl = null; mLetzter = [z.von, z.nach].filter((x) => x >= 0);
    if (inMuehle(n.b, z.nach, ICH) && nehmbar(n, FUCHS).length) { n.dran = ICH; n.nehmen = true; }
    muehle = n; muehleMalen(); muehleWeiter();
  }
  function muehleMalen() {
    const b = $("spBrett"); b.textContent = ""; b.className = "sp-muehle";
    const ns = "http://www.w3.org/2000/svg", svg = document.createElementNS(ns, "svg");
    svg.setAttribute("viewBox", "-0.6 -0.6 7.2 7.2");
    const linie = (x1, y1, x2, y2) => { const l = document.createElementNS(ns, "line"); Object.entries({ x1, y1, x2, y2 }).forEach(([k, v]) => l.setAttribute(k, v)); l.setAttribute("class", "ml"); svg.append(l); };
    for (const k of [0, 1, 2]) { const a = k, e = 6 - k; linie(a, a, e, a); linie(e, a, e, e); linie(e, e, a, e); linie(a, e, a, a); }
    linie(3, 0, 3, 2); linie(3, 4, 3, 6); linie(0, 3, 2, 3); linie(4, 3, 6, 3);
    const darf = muehle.nehmen ? new Set(nehmbar(muehle, FUCHS)) : null;
    POS.forEach(([x, y], i) => {
      const g = document.createElementNS(ns, "circle"); g.setAttribute("cx", x); g.setAttribute("cy", y);
      const v = muehle.b[i];
      g.setAttribute("r", v ? 0.36 : 0.14);
      g.setAttribute("class", "mp " + (v === ICH ? "ich" : v === FUCHS ? "fx" : "leer") + (i === mAuswahl ? " aw" : "") + (mLetzter.includes(i) ? " lz" : "") + (darf && darf.has(i) ? " weg" : ""));
      const hit = document.createElementNS(ns, "circle"); hit.setAttribute("cx", x); hit.setAttribute("cy", y); hit.setAttribute("r", 0.48); hit.setAttribute("class", "hit");
      hit.addEventListener("click", () => muehleTipp(i));
      svg.append(g, hit);
    });
    b.append(svg);
    $("spZuege").textContent = "Deine Steine: " + steine(muehle, ICH) + " auf dem Brett, " + muehle.hand[ICH] + " in der Hand · Fuchs: " + steine(muehle, FUCHS) + " auf dem Brett, " + muehle.hand[FUCHS] + " in der Hand";
  }
  function muehleStart(neu) {
    muehle = !neu && S.muehle && Array.isArray(S.muehle.b) ? S.muehle : neuMuehle();
    if (neu && S.farbe === "b") muehle.dran = FUCHS;
    mAuswahl = null; mLetzter = []; muehleMalen(); muehleWeiter();
  }

  // ---------- Rahmen ----------
  function start(neu) {
    if (neu) { delete S.ergebnis; delete S.pgn; delete S.fen; delete S.muehle; schach = null; muehle = null; }
    $("spArt").value = S.art; $("spStufe").value = S.stufe; $("spFarbe").value = S.farbe;
    $("spFarbe").options[0].textContent = S.art === "schach" ? "Ich spiele Weiß" : "Ich fange an";
    $("spFarbe").options[1].textContent = S.art === "schach" ? "Ich spiele Schwarz" : "Fuchs fängt an";
    if (S.art === "schach") { muehle = null; schachStart(neu); } else { schach = null; muehleStart(neu); }
  }
  function zusammenfassung() {
    const stufe = { leicht: "leicht", mittel: "mittel", stark: "stark" }[S.stufe];
    if (S.art === "schach" && schach) {
      return "[Spielbrett] Ich spiele Schach gegen den Computer (Stufe " + stufe + "), ich bin " + (S.farbe === "w" ? "Weiß" : "Schwarz") + ". "
        + (S.ergebnis ? "Ergebnis: " + S.ergebnis + " " : "") + "Partie bisher: " + (schach.pgn({ maxWidth: 0 }).replace(/\[.*?\]\s*/g, "").replace(/\s*[*]\s*$/, "").trim() || "noch keine Züge") + ". Stellung (FEN): " + schach.fen()
        + ". Sag mir kurz und ehrlich, was du siehst: gute Züge, Fehler, eine Idee für den nächsten Plan.";
    }
    if (muehle) {
      const z = (p) => muehle.b.map((v, i) => (v === p ? i : -1)).filter((i) => i >= 0).join(",");
      return "[Spielbrett] Ich spiele Mühle gegen den Computer (Stufe " + stufe + "). " + (S.ergebnis ? "Ergebnis: " + S.ergebnis + " " : "")
        + "Meine Steine auf Feldern " + (z(ICH) || "keine") + " (" + muehle.hand[ICH] + " in der Hand), Computer auf " + (z(FUCHS) || "keine") + " (" + muehle.hand[FUCHS] + " in der Hand). Felder 0 bis 23 zeilenweise von oben links. Gib mir einen Tipp oder sag, wie es lief.";
    }
    return "";
  }
  function oeffnen(art) {
    if (art === "schach" || art === "muehle") { if (art !== S.art) { S.art = art; start(true); } else start(false); }
    else start(false);
    $("dlgSpiel").showModal();
  }
  $("spArt").onchange = () => { S.art = $("spArt").value; start(true); };
  $("spStufe").onchange = () => { S.stufe = $("spStufe").value; sichern(); };
  $("spFarbe").onchange = () => { S.farbe = $("spFarbe").value; start(true); };
  $("spNeu").onclick = () => start(true);
  $("spZu").onclick = () => { sichern(); $("dlgSpiel").close(); };
  $("spFrag").onclick = () => { const t = zusammenfassung(); sichern(); $("dlgSpiel").close(); if (t && window.fuchsFrage) window.fuchsFrage(t); };
  window.Spielbrett = { oeffnen };
})();
