// Mühle: eigene Regeln (Setzen, Ziehen, Springen mit 3 Steinen, Mühlen schützen) und kleine Spiel-KI.
(function () {
  const POS = [[0,0],[3,0],[6,0],[1,1],[3,1],[5,1],[2,2],[3,2],[4,2],[0,3],[1,3],[2,3],[4,3],[5,3],[6,3],[2,4],[3,4],[4,4],[1,5],[3,5],[5,5],[0,6],[3,6],[6,6]];
  const NB = [[1,9],[0,2,4],[1,14],[4,10],[1,3,5,7],[4,13],[7,11],[4,6,8],[7,12],[0,10,21],[3,9,11,18],[6,10,15],[8,13,17],[5,12,14,20],[2,13,23],[11,16],[15,17,19],[12,16],[10,19],[16,18,20,22],[13,19],[9,22],[19,21,23],[14,22]];
  const MILLS = [[0,1,2],[3,4,5],[6,7,8],[9,10,11],[12,13,14],[15,16,17],[18,19,20],[21,22,23],[0,9,21],[3,10,18],[6,11,15],[1,4,7],[16,19,22],[8,12,17],[5,13,20],[2,14,23]];
  const ICH = 1, FX = 2, ALLE = [...Array(24).keys()];
  let A, D, m, auswahl = null, letzte = [], denkt = false;

  const steine = (s, p) => s.b.filter((x) => x === p).length;
  const inMuehle = (b, i, p) => MILLS.some((ml) => ml.includes(i) && ml.every((j) => b[j] === p));
  const nehmbar = (b, p) => { const alle = ALLE.filter((i) => b[i] === p), frei = alle.filter((i) => !inMuehle(b, i, p)); return frei.length ? frei : alle; };
  function zuege(s, p) {
    if (s.hand[p] > 0) return ALLE.filter((i) => !s.b[i]).map((i) => ({ von: -1, nach: i }));
    const out = [], fliegen = steine(s, p) === 3;
    for (const i of ALLE) if (s.b[i] === p) for (const j of fliegen ? ALLE : NB[i]) if (!s.b[j]) out.push({ von: i, nach: j });
    return out;
  }
  const verloren = (s, p) => (s.hand[p] === 0 && steine(s, p) < 3) || !zuege(s, p).length;
  function ziehe(s, z, p) {
    const n = { b: s.b.slice(), hand: s.hand.slice(), dran: 3 - p, ruhe: s.ruhe + 1 };
    if (z.von < 0) n.hand[p]--; else n.b[z.von] = 0;
    n.b[z.nach] = p;
    if (z.weg >= 0) { n.b[z.weg] = 0; n.ruhe = 0; }
    return n;
  }
  function vollZuege(s) { // mit Wegnehmen als Teil des Zugs
    const p = s.dran, out = [];
    if (verloren(s, p)) return out;
    for (const z of zuege(s, p)) {
      const b = s.b.slice(); if (z.von >= 0) b[z.von] = 0; b[z.nach] = p;
      const weg = inMuehle(b, z.nach, p) ? nehmbar(b, 3 - p) : [];
      if (weg.length) for (const w of weg) out.push({ ...z, weg: w }); else out.push({ ...z, weg: -1 });
    }
    return out;
  }
  function wert(s, keineZuege, t) {
    if (keineZuege || s.ruhe > 60) return verloren(s, FX) ? -1e5 - t : verloren(s, ICH) ? 1e5 + t : 0;
    let w = (steine(s, FX) + s.hand[FX] - steine(s, ICH) - s.hand[ICH]) * 100 + (zuege(s, FX).length - zuege(s, ICH).length) * 3;
    for (const ml of MILLS) { const f = ml.filter((j) => s.b[j] === FX).length, i = ml.filter((j) => s.b[j] === ICH).length;
      if (!i && f === 2) w += 12; if (!f && i === 2) w -= 12; }
    return w;
  }
  function weiter() {
    D.m = m; A.speichern(); malen();
    if (verloren(m, ICH)) return A.ende("muehle", "Fuchs gewinnt diese Partie.");
    if (verloren(m, FX)) return A.ende("muehle", "Du hast gewonnen!");
    if (m.ruhe > 60) return A.ende("muehle", "Unentschieden, lange nichts passiert.");
    if (m.dran === FX) {
      denkt = true; A.status("Fuchs überlegt …");
      return setTimeout(() => {
        const z = A.besterZug(m, { leicht: 1, mittel: 3, stark: 4 }[A.stufe] || 3, { zuege: vollZuege, zug: (s, z) => ziehe(s, z, s.dran), wert, fuchsDran: (s) => s.dran === FX });
        denkt = false; if (!z) return;
        m = ziehe(m, z, FX); letzte = [z.von, z.nach];
        if (z.weg >= 0) A.status("Mühle! Fuchs nimmt dir einen Stein.");
        setTimeout(weiter, z.weg >= 0 ? 900 : 0); malen();
      }, 50);
    }
    if (m.nehmen) return A.status("Mühle! Tipp einen Stein von Fuchs an, um ihn wegzunehmen.");
    A.status("Du bist dran. " + (m.hand[ICH] ? "Setz einen Stein (" + m.hand[ICH] + " übrig)." : steine(m, ICH) === 3 ? "Du darfst springen." : "Zieh einen Stein auf ein freies Nachbarfeld."));
  }
  function tipp(i) {
    if (denkt || m.dran !== ICH || D.ergebnis) return;
    if (m.nehmen) {
      if (!nehmbar(m.b, FX).includes(i)) return A.status("Den darfst du nicht nehmen: Steine in einer Mühle sind geschützt.");
      m.b[i] = 0; m.nehmen = false; m.dran = FX; m.ruhe = 0; letzte = []; return weiter();
    }
    let z = null;
    if (m.hand[ICH]) { if (!m.b[i]) z = { von: -1, nach: i }; }
    else if (m.b[i] === ICH) { auswahl = i; return malen(); }
    else z = zuege(m, ICH).find((x) => x.von === auswahl && x.nach === i) || null;
    if (!z) return A.status(m.hand[ICH] ? "Setz deinen Stein auf ein freies Feld." : "Da geht's nicht hin. Erst einen eigenen Stein antippen.");
    const n = ziehe(m, { ...z, weg: -1 }, ICH); auswahl = null; letzte = [z.von, z.nach];
    if (inMuehle(n.b, z.nach, ICH)) { n.dran = ICH; n.nehmen = true; }
    m = n; weiter();
  }
  function malen() {
    const ns = "http://www.w3.org/2000/svg", svg = document.createElementNS(ns, "svg"), mk = (tag, at) => { const e = document.createElementNS(ns, tag); for (const k in at) e.setAttribute(k, at[k]); svg.append(e); return e; };
    svg.setAttribute("viewBox", "-0.6 -0.6 7.2 7.2");
    for (const k of [0, 1, 2]) mk("rect", { x: k, y: k, width: 6 - 2 * k, height: 6 - 2 * k, class: "ml", fill: "none" });
    for (const [a, b, c, d] of [[3, 0, 3, 2], [3, 4, 3, 6], [0, 3, 2, 3], [4, 3, 6, 3]]) mk("line", { x1: a, y1: b, x2: c, y2: d, class: "ml" });
    const weg = m.nehmen ? nehmbar(m.b, FX) : [];
    POS.forEach(([x, y], i) => {
      const v = m.b[i];
      mk("circle", { cx: x, cy: y, r: v ? 0.36 : 0.14, class: "mp " + (["leer", "ich", "fx"][v]) + (i === auswahl ? " aw" : "") + (letzte.includes(i) ? " lz" : "") + (weg.includes(i) ? " weg" : "") });
      mk("circle", { cx: x, cy: y, r: 0.48, class: "hit" }).addEventListener("click", () => tipp(i));
    });
    A.brett("sp-muehle").append(svg);
    A.info("Du: " + steine(m, ICH) + " auf dem Brett, " + m.hand[ICH] + " in der Hand · Fuchs: " + steine(m, FX) + " auf dem Brett, " + m.hand[FX] + " in der Hand");
  }
  Spiele.neu("muehle", {
    optionen: [["ich", "Ich fange an"], ["fuchs", "Fuchs fängt an"]],
    start(api, d) {
      A = api; D = d; auswahl = null; letzte = []; denkt = false;
      m = d.m || { b: Array(24).fill(0), hand: [0, 9, 9], dran: d.option === "fuchs" ? FX : ICH, ruhe: 0 };
      if (d.ergebnis) { malen(); return A.status(d.ergebnis); }
      weiter();
    },
    bericht: (api, d) => {
      const z = (p) => m.b.map((v, i) => (v === p ? i : -1)).filter((i) => i >= 0).join(",") || "keine";
      return "Mühle gegen den Computer. " + (d.ergebnis ? "Ergebnis: " + d.ergebnis + " " : "") + "Meine Steine auf " + z(ICH) + " (" + m.hand[ICH] + " in der Hand), Computer auf " + z(FX) + " (" + m.hand[FX] + " in der Hand), Felder 0 bis 23 zeilenweise von oben links. Gib mir einen Tipp oder sag, wie es lief.";
    },
  });
})();
