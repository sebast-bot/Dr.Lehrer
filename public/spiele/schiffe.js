// Schiffe versenken gegen Fuchs: 10 × 10 Felder, Koordinaten A–J und 1–10 (wie im Koordinatensystem).
(function () {
  const N = 10, FLOTTE = [5, 4, 3, 3, 2], BU = "ABCDEFGHIJ";
  let A, D, denkt = false;
  const name = (i) => BU[i % N] + (Math.floor(i / N) + 1);
  function verteilen() { // Schiffe zufällig, ohne dass sie sich berühren
    const feld = Array(N * N).fill(-1);
    FLOTTE.forEach((len, s) => {
      for (;;) {
        const quer = Math.random() < 0.5, r = Math.floor(Math.random() * (quer ? N : N - len + 1)), c = Math.floor(Math.random() * (quer ? N - len + 1 : N));
        const teile = [...Array(len)].map((_, k) => (r + (quer ? 0 : k)) * N + c + (quer ? k : 0));
        const frei = teile.every((i) => { const ri = Math.floor(i / N), ci = i % N; for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) { const rr = ri + dr, cc = ci + dc; if (rr >= 0 && rr < N && cc >= 0 && cc < N && feld[rr * N + cc] >= 0) return false; } return true; });
        if (frei) { teile.forEach((i) => (feld[i] = s)); break; }
      }
    });
    return feld;
  }
  const versenkt = (feld, schuss, s) => feld.every((v, i) => v !== s || schuss[i]);
  const alleWeg = (feld, schuss) => FLOTTE.every((_, s) => versenkt(feld, schuss, s));
  function fuchsZielt() { // leicht: zufällig; mittel: jagt Treffer weiter; stark: zusätzlich Schachbrettmuster
    const g = D.g, offen = [...Array(N * N).keys()].filter((i) => !g.meinSchuss[i]);
    if (A.stufe !== "leicht") {
      const treffer = offen.filter((i) => [i - 1, i + 1, i - N, i + N].some((j) => j >= 0 && j < N * N && Math.abs((j % N) - (i % N)) <= 1 && g.meinSchuss[j] && g.mein[j] >= 0 && !versenkt(g.mein, g.meinSchuss, g.mein[j])));
      if (treffer.length) return A.zufall(treffer);
      if (A.stufe === "stark") { const muster = offen.filter((i) => (Math.floor(i / N) + i) % 2 === 0); if (muster.length) return A.zufall(muster); }
    }
    return A.zufall(offen);
  }
  function feldMalen(titel, feld, schuss, offen, klick) {
    const w = A.el("div", "sp-meer"); w.append(A.el("div", "qnr", titel));
    const g = A.el("div", "meer");
    g.append(A.el("i", "", ""));
    for (const b of BU) g.append(A.el("i", "", b));
    for (let r = 0; r < N; r++) {
      g.append(A.el("i", "", String(r + 1)));
      for (let c = 0; c < N; c++) {
        const i = r * N + c, k = A.el("button", "mz"); k.type = "button";
        if (schuss[i]) k.classList.add(feld[i] >= 0 ? (versenkt(feld, schuss, feld[i]) ? "weg" : "treffer") : "wasser");
        else if (offen && feld[i] >= 0) k.classList.add("schiff");
        if (klick) k.onclick = () => klick(i);
        k.setAttribute("aria-label", name(i)); g.append(k);
      }
    }
    w.append(g); return w;
  }
  function malen() {
    const g = D.g, b = A.brett("sp-schiffe");
    b.append(feldMalen("Fuchs' Meer: hier schießt du", g.fuchs, g.fuchsSchuss, !!D.ergebnis, schiesse), feldMalen("Dein Meer", g.mein, g.meinSchuss, true, null));
    const rest = (feld, schuss) => FLOTTE.filter((_, s) => !versenkt(feld, schuss, s)).length;
    A.info("Schiffe übrig: Fuchs " + rest(g.fuchs, g.fuchsSchuss) + " · du " + rest(g.mein, g.meinSchuss) + " · Flotte: 5, 4, 3, 3, 2 Felder");
  }
  function schiesse(i) {
    const g = D.g; if (denkt || D.ergebnis || g.fuchsSchuss[i]) return;
    g.fuchsSchuss[i] = 1; g.schuesse++;
    const s = g.fuchs[i]; let t = name(i) + ": " + (s < 0 ? "Wasser." : versenkt(g.fuchs, g.fuchsSchuss, s) ? "Versenkt!" : "Treffer!");
    malen(); A.speichern();
    if (alleWeg(g.fuchs, g.fuchsSchuss)) return A.ende("schiffe", "Alle Schiffe versenkt, du hast gewonnen! (" + g.schuesse + " Schüsse)");
    if (s >= 0) return A.status(t + " Du darfst nochmal.");
    denkt = true; A.status(t + " Fuchs zielt …");
    const fuchs = () => {
      const z = fuchsZielt(); g.meinSchuss[z] = 1; const m = g.mein[z];
      t = "Fuchs schießt auf " + name(z) + ": " + (m < 0 ? "Wasser." : versenkt(g.mein, g.meinSchuss, m) ? "Versenkt!" : "Treffer!");
      malen(); A.speichern(); A.status(t);
      if (alleWeg(g.mein, g.meinSchuss)) { denkt = false; return A.ende("schiffe", "Fuchs hat deine Flotte versenkt."); }
      if (m >= 0) return setTimeout(fuchs, 700); // bei Treffer darf Fuchs nochmal
      denkt = false; setTimeout(() => A.status(t + " Du bist dran."), 600);
    };
    setTimeout(fuchs, 700);
  }
  Spiele.neu("schiffe", {
    start(api, d) {
      A = api; D = d; denkt = false;
      if (!d.g) d.g = { mein: verteilen(), fuchs: verteilen(), meinSchuss: Array(N * N).fill(0), fuchsSchuss: Array(N * N).fill(0), schuesse: 0 };
      malen(); A.status(d.ergebnis || "Tipp oben ein Feld an, um zu schießen. Treffer = du darfst nochmal.");
    },
    bericht: (api, d) => "Schiffe versenken: " + (d.ergebnis || "Spiel läuft noch") + ". Erklär mir, wie das mit dem Koordinatensystem in Mathe zusammenhängt.",
  });
})();
