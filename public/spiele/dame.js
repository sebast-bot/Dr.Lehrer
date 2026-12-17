// Dame (deutsche Regeln): Steine ziehen schräg vorwärts, schlagen auch rückwärts, Schlagzwang,
// Mehrfachschlag, Damen ziehen und schlagen über beliebig viele Felder.
(function () {
  const ICH = 1, FX = 2; // Steine: 1/2 = Stein, 3/4 = Dame (Besitzer = Wert % 2 ? ICH : FX)
  const wem = (v) => (v ? (v % 2 ? ICH : FX) : 0), istDame = (v) => v > 2;
  const DIR = [[-1, -1], [-1, 1], [1, -1], [1, 1]];
  let A, D, s, pfad = [], denkt = false;

  const im = (r, c) => r >= 0 && r < 8 && c >= 0 && c < 8;
  function startBrett() { const b = Array(64).fill(0); for (let i = 0; i < 64; i++) { const r = i >> 3, c = i & 7; if ((r + c) % 2) b[i] = r < 3 ? FX : r > 4 ? ICH : 0; } return b; }
  function schlaege(b, i, v, weg) { // alle maximalen Schlagfolgen ab Feld i
    const out = [], r = i >> 3, c = i & 7, p = wem(v);
    for (const [dr, dc] of DIR) {
      let rr = r + dr, cc = c + dc;
      if (istDame(v)) while (im(rr, cc) && !b[rr * 8 + cc]) { rr += dr; cc += dc; }
      if (!im(rr, cc)) continue;
      const g = rr * 8 + cc;
      if (wem(b[g]) !== 3 - p || weg.includes(g)) continue;
      let lr = rr + dr, lc = cc + dc;
      while (im(lr, lc) && !b[lr * 8 + lc]) {
        const l = lr * 8 + lc, b2 = b.slice(); b2[i] = 0; b2[l] = v;
        const weiter = schlaege(b2, l, v, [...weg, g]);
        if (weiter.length) for (const f of weiter) out.push({ pfad: [i, ...f.pfad], weg: [g, ...f.weg] });
        else out.push({ pfad: [i, l], weg: [g] });
        if (!istDame(v)) break;
        lr += dr; lc += dc;
      }
    }
    return out;
  }
  function zuege(st) {
    const p = st.dran, b = st.b, sch = [], ein = [];
    for (let i = 0; i < 64; i++) {
      if (wem(b[i]) !== p) continue;
      sch.push(...schlaege(b, i, b[i], []));
      const r = i >> 3, c = i & 7;
      for (const [dr, dc] of DIR) {
        if (!istDame(b[i]) && dr !== (p === ICH ? -1 : 1)) continue;
        let rr = r + dr, cc = c + dc;
        while (im(rr, cc) && !b[rr * 8 + cc]) { ein.push({ pfad: [i, rr * 8 + cc], weg: [] }); if (!istDame(b[i])) break; rr += dr; cc += dc; }
      }
    }
    return sch.length ? sch : ein; // Schlagzwang
  }
  function ziehe(st, z) {
    const b = st.b.slice(), von = z.pfad[0], nach = z.pfad[z.pfad.length - 1];
    let v = b[von]; b[von] = 0; for (const g of z.weg) b[g] = 0;
    if (!istDame(v) && (nach >> 3) === (wem(v) === ICH ? 0 : 7)) v += 2;
    b[nach] = v;
    return { b, dran: 3 - st.dran, ruhe: z.weg.length || !istDame(v) ? 0 : st.ruhe + 1 };
  }
  function wert(st, keineZuege, t) {
    if (keineZuege) return st.dran === FX ? -1e5 - t : 1e5 + t;
    let w = 0;
    st.b.forEach((v, i) => { if (!v) return; const r = i >> 3; const x = istDame(v) ? 300 : 100 + (wem(v) === FX ? r : 7 - r) * 4; w += wem(v) === FX ? x : -x; });
    return w;
  }
  function weiter() {
    D.s = s; A.speichern(); malen();
    const zs = zuege(s);
    if (!zs.length) return A.ende("dame", s.dran === ICH ? "Du kannst nicht mehr ziehen, Fuchs gewinnt." : "Du hast gewonnen!");
    if (s.ruhe >= 30) return A.ende("dame", "Unentschieden.");
    if (s.dran === FX) {
      denkt = true; A.status("Fuchs überlegt …");
      return setTimeout(() => {
        const z = A.besterZug(s, { leicht: 2, mittel: 4, stark: 6 }[A.stufe] || 4, { zuege, zug: ziehe, wert, fuchsDran: (x) => x.dran === FX });
        denkt = false; s = ziehe(s, z); D.letzter = z.pfad; weiter();
      }, 50);
    }
    A.status(zs[0].weg.length ? "Du musst schlagen! Stein antippen, dann Feld für Feld springen." : "Du bist dran.");
  }
  function tipp(i) {
    if (denkt || s.dran !== ICH || D.ergebnis) return;
    const zs = zuege(s);
    if (wem(s.b[i]) === ICH && pfad.length <= 1) { pfad = zs.some((z) => z.pfad[0] === i) ? [i] : []; if (!pfad.length) A.status("Dieser Stein kann gerade nicht ziehen."); return malen(); }
    if (!pfad.length) return;
    const neu = [...pfad, i], passt = zs.filter((z) => neu.every((f, k) => z.pfad[k] === f));
    if (!passt.length) return A.status("Da geht's nicht hin.");
    const fertig = passt.find((z) => z.pfad.length === neu.length);
    if (fertig) { s = ziehe(s, fertig); D.letzter = fertig.pfad; pfad = []; return weiter(); }
    pfad = neu; malen(); A.status("Weiter springen!");
  }
  function malen() {
    const zs = s.dran === ICH ? zuege(s) : [], ziele = new Set();
    if (pfad.length) for (const z of zs) if (pfad.every((f, k) => z.pfad[k] === f) && z.pfad[pfad.length] != null) ziele.add(z.pfad[pfad.length]);
    A.raster("sp-schach sp-dame", 8, 8, (r, c, k) => {
      const i = r * 8 + c, v = s.b[i];
      k.className = "fd " + ((r + c) % 2 ? "dk" : "hl");
      if (v) k.append(A.el("span", "dst " + (wem(v) === ICH ? "ich" : "fx") + (istDame(v) ? " dame" : "")));
      if (pfad.includes(i)) k.classList.add("aw");
      if (ziele.has(i)) k.classList.add("ziel");
      if ((D.letzter || []).includes(i)) k.classList.add("lz");
    }, (r, c) => tipp(r * 8 + c));
    const n = (p) => s.b.filter((v) => wem(v) === p).length;
    A.info("Deine Steine: " + n(ICH) + " · Fuchs: " + n(FX) + " · Dame = Stein mit Krone (erreicht die letzte Reihe)");
  }
  Spiele.neu("dame", {
    optionen: [["ich", "Ich fange an"], ["fuchs", "Fuchs fängt an"]],
    start(api, d) {
      A = api; D = d; pfad = []; denkt = false;
      s = d.s || { b: startBrett(), dran: d.option === "fuchs" ? FX : ICH, ruhe: 0 };
      if (d.ergebnis) { malen(); return A.status(d.ergebnis); }
      weiter();
    },
    bericht: (api, d) => "Dame gegen den Computer. " + (d.ergebnis || "Partie läuft noch.") + " Ich habe " + s.b.filter((v) => wem(v) === ICH).length + " Steine, der Computer " + s.b.filter((v) => wem(v) === FX).length + ". Gib mir einen Strategie-Tipp für Dame.",
  });
})();
