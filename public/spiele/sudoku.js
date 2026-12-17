// Sudoku: jedes Rätsel wird neu erzeugt und hat genau eine Lösung.
(function () {
  let A, D, wahl = -1;
  const reihe = (i) => i / 9 | 0, spalte = (i) => i % 9, box = (i) => ((reihe(i) / 3 | 0) * 3 + (spalte(i) / 3 | 0));
  const passt = (g, i, n) => { for (let j = 0; j < 81; j++) if (j !== i && g[j] === n && (reihe(j) === reihe(i) || spalte(j) === spalte(i) || box(j) === box(i))) return false; return true; };
  function fuelle(g) { // füllt ein leeres Gitter zufällig
    const i = g.indexOf(0); if (i < 0) return true;
    for (const n of A.mischen([1, 2, 3, 4, 5, 6, 7, 8, 9])) { if (passt(g, i, n)) { g[i] = n; if (fuelle(g)) return true; } }
    g[i] = 0; return false;
  }
  function anzahl(g, grenze) { // Anzahl Lösungen, höchstens bis zur Grenze gezählt
    const i = g.indexOf(0); if (i < 0) return 1;
    let z = 0;
    for (let n = 1; n <= 9 && z < grenze; n++) if (passt(g, i, n)) { g[i] = n; z += anzahl(g, grenze - z); }
    g[i] = 0; return z;
  }
  function erzeuge() {
    const voll = Array(81).fill(0); fuelle(voll);
    const raetsel = voll.slice(), ziel = { leicht: 40, mittel: 32, stark: 26 }[A.stufe] || 32;
    for (const i of A.mischen([...Array(81).keys()])) {
      if (raetsel.filter(Boolean).length <= ziel) break;
      const alt = raetsel[i]; raetsel[i] = 0;
      if (anzahl(raetsel.slice(), 2) !== 1) raetsel[i] = alt;
    }
    return { loesung: voll, start: raetsel, eintrag: raetsel.slice(), fehler: 0, t0: Date.now() };
  }
  function malen() {
    const p = D.p, b = A.raster("sp-sudoku", 9, 9, (r, c, k) => {
      const i = r * 9 + c, v = p.eintrag[i];
      k.className = "fd" + (p.start[i] ? " fest" : "") + (v && v !== p.loesung[i] ? " falsch" : "") + (i === wahl ? " aw" : "")
        + (wahl >= 0 && v && v === p.eintrag[wahl] ? " gleich" : "") + (c % 3 === 2 && c < 8 ? " rr" : "") + (r % 3 === 2 && r < 8 ? " ru" : "");
      k.textContent = v || "";
    }, (r, c) => { wahl = r * 9 + c; malen(); });
    const pad = A.el("div", "sp-pad");
    for (let n = 1; n <= 9; n++) pad.append(A.knopf(String(n), () => setze(n)));
    pad.append(A.knopf("⌫", () => setze(0)));
    b.after(pad);
    A.info("Fehler: " + p.fehler + " · Feld antippen, dann Zahl wählen.");
  }
  function setze(n) {
    const p = D.p; if (wahl < 0 || p.start[wahl] || D.ergebnis) return;
    p.eintrag[wahl] = n;
    if (n && n !== p.loesung[wahl]) { p.fehler++; A.status("Hm, die " + n + " passt da nicht."); } else A.status("");
    A.speichern(); malen();
    if (p.eintrag.every((v, i) => v === p.loesung[i])) A.ende("sudoku", "Gelöst in " + Math.round((Date.now() - p.t0) / 60000) + " Minuten mit " + p.fehler + " Fehlern!");
  }
  Spiele.neu("sudoku", {
    start(api, d) {
      A = api; D = d; wahl = -1;
      if (!d.p) { A.status("Baue ein neues Rätsel …"); d.p = erzeuge(); A.speichern(); }
      malen(); A.status(d.ergebnis || "Los geht's!");
    },
    bericht: (api, d) => "Sudoku: " + (d.ergebnis || "noch nicht fertig, " + d.p.eintrag.filter(Boolean).length + " von 81 Feldern ausgefüllt, " + d.p.fehler + " Fehler") + ". Verrat mir eine gute Sudoku-Strategie.",
  });
})();
