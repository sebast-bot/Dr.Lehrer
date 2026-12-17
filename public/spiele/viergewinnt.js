// Vier gewinnt: 7 Spalten, 6 Reihen, Spalte antippen.
(function () {
  const ICH = 1, FX = 2, R = 6, C = 7;
  let A, D, s, denkt = false;
  const LINIEN = [];
  for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) for (const [dr, dc] of [[0, 1], [1, 0], [1, 1], [1, -1]]) {
    const l = [0, 1, 2, 3].map((k) => [r + dr * k, c + dc * k]);
    if (l.every(([a, b]) => a >= 0 && a < R && b >= 0 && b < C)) LINIEN.push(l.map(([a, b]) => a * C + b));
  }
  const sieger = (b) => { for (const l of LINIEN) if (b[l[0]] && l.every((i) => b[i] === b[l[0]])) return { p: b[l[0]], l }; return null; };
  const zuege = (st) => (sieger(st.b) ? [] : [3, 2, 4, 1, 5, 0, 6].filter((c) => !st.b[c]));
  function ziehe(st, c) { const b = st.b.slice(); let r = R - 1; while (b[r * C + c]) r--; b[r * C + c] = st.dran; return { b, dran: 3 - st.dran, letzt: r * C + c }; }
  function wert(st, keine, t) {
    const g = sieger(st.b); if (g) return g.p === FX ? 1e5 + t : -1e5 - t;
    if (keine) return 0;
    let w = 0;
    for (const l of LINIEN) { const f = l.filter((i) => st.b[i] === FX).length, m = l.filter((i) => st.b[i] === ICH).length;
      if (!m) w += [0, 1, 5, 40][f] || 0; if (!f) w -= [0, 1, 5, 45][m] || 0; }
    return w;
  }
  function weiter() {
    D.s = s; A.speichern(); malen();
    const g = sieger(s.b);
    if (g) return A.ende("viergewinnt", g.p === ICH ? "Vier in einer Reihe, du hast gewonnen!" : "Fuchs hat vier in einer Reihe.");
    if (!zuege(s).length) return A.ende("viergewinnt", "Brett voll, unentschieden.");
    if (s.dran === FX) {
      denkt = true; A.status("Fuchs überlegt …");
      return setTimeout(() => { const c = A.besterZug(s, { leicht: 2, mittel: 5, stark: 7 }[A.stufe] || 5, { zuege, zug: ziehe, wert, fuchsDran: (x) => x.dran === FX }); denkt = false; s = ziehe(s, c); weiter(); }, 50);
    }
    A.status("Du bist dran: Tipp eine Spalte an.");
  }
  function malen() {
    const g = sieger(s.b);
    A.raster("sp-vier", R, C, (r, c, k) => {
      const i = r * C + c; k.className = "fd";
      if (s.b[i]) k.append(A.el("span", "chip4 " + (s.b[i] === ICH ? "ich" : "fx") + (g && g.l.includes(i) ? " sieg" : "") + (i === s.letzt ? " neu" : "")));
    }, (r, c) => { if (!denkt && s.dran === ICH && !D.ergebnis && !s.b[c]) { s = ziehe(s, c); weiter(); } });
    A.info("Du spielst Gelb, Fuchs Orange.");
  }
  Spiele.neu("viergewinnt", {
    optionen: [["ich", "Ich fange an"], ["fuchs", "Fuchs fängt an"]],
    start(api, d) { A = api; D = d; denkt = false; s = d.s || { b: Array(R * C).fill(0), dran: d.option === "fuchs" ? FX : ICH }; if (d.ergebnis) { malen(); return A.status(d.ergebnis); } weiter(); },
    bericht: (api, d) => "Vier gewinnt gegen den Computer: " + (d.ergebnis || "Spiel läuft noch") + ". Erklär mir einen guten Trick für Vier gewinnt.",
  });
})();
