// Schach: Regeln mit chess.js, Gegner Stockfish (läuft lokal als Web Worker).
(function () {
  const FIG = { wk: "♔", wq: "♕", wr: "♖", wb: "♗", wn: "♘", wp: "♙", bk: "♚", bq: "♛", br: "♜", bb: "♝", bn: "♞", bp: "♟" };
  const STUFE = { leicht: { skill: 0, zeit: 250, tiefe: 2 }, mittel: { skill: 5, zeit: 500, tiefe: 6 }, stark: { skill: 12, zeit: 900, tiefe: 12 } };
  let Chess = null, engine = null, spiel = null, A = null, D = null, auswahl = null, denkt = false;

  const ich = () => D.option; // "w" oder "b"
  function sichern() { D.pgn = spiel.pgn(); A.speichern(); }
  function weiter() {
    sichern(); malen();
    if (spiel.isGameOver()) {
      let t = "Unentschieden.";
      if (spiel.isCheckmate()) t = spiel.turn() === ich() ? "Schachmatt, Fuchs gewinnt." : "Schachmatt! Du hast gewonnen!";
      else if (spiel.isStalemate()) t = "Patt, unentschieden.";
      return A.ende("schach", t);
    }
    if (spiel.turn() !== ich()) return fuchsDenkt();
    A.status((spiel.inCheck() ? "Schach! " : "") + "Du bist dran.");
  }
  function fuchsDenkt() {
    if (!engine) return A.status("Der Schach-Gegner konnte nicht starten. Lad die Seite neu.");
    denkt = true; A.status("Fuchs überlegt …");
    const st = STUFE[A.stufe] || STUFE.mittel;
    engine.postMessage("setoption name Skill Level value " + st.skill);
    engine.postMessage("position fen " + spiel.fen());
    engine.postMessage("go depth " + st.tiefe + " movetime " + st.zeit);
  }
  function fuchsZug(uci) {
    denkt = false;
    if (!spiel || spiel.turn() === ich() || uci === "(none)") return;
    try { spiel.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] || "q" }); } catch { return; }
    weiter();
  }
  function tipp(feld) {
    if (denkt || spiel.isGameOver() || spiel.turn() !== ich()) return;
    if (auswahl && spiel.moves({ square: auswahl, verbose: true }).some((m) => m.to === feld)) {
      spiel.move({ from: auswahl, to: feld, promotion: "q" }); auswahl = null; return weiter();
    }
    const f = spiel.get(feld);
    auswahl = f && f.color === ich() ? feld : null;
    malen();
  }
  function malen() {
    const brett = spiel.board(), ziele = new Set(), h = spiel.history({ verbose: true }), letzt = h[h.length - 1];
    if (auswahl) for (const m of spiel.moves({ square: auswahl, verbose: true })) ziele.add(m.to);
    const dreh = ich() === "b";
    A.raster("sp-schach", 8, 8, (r0, c0, k) => {
      const r = dreh ? 7 - r0 : r0, c = dreh ? 7 - c0 : c0, feld = "abcdefgh"[c] + (8 - r), f = brett[r][c];
      k.className = "fd " + ((r + c) % 2 ? "dk" : "hl");
      if (f) k.append(A.el("span", "fg " + f.color, FIG[f.color + f.type] + "\uFE0E"));
      if (feld === auswahl) k.classList.add("aw");
      if (ziele.has(feld)) k.classList.add(f ? "ziel schlag" : "ziel");
      if (letzt && (feld === letzt.from || feld === letzt.to)) k.classList.add("lz");
      if (c0 === 0) k.append(A.el("i", "ko kr", String(8 - r)));
      if (r0 === 7) k.append(A.el("i", "ko kc", "abcdefgh"[c]));
      k.setAttribute("aria-label", feld + (f ? " " + f.color + f.type : ""));
    }, (r0, c0) => { const r = dreh ? 7 - r0 : r0, c = dreh ? 7 - c0 : c0; tipp("abcdefgh"[c] + (8 - r)); });
    const z = spiel.history().reduce((t, m, i) => t + (i % 2 ? " " : (i ? "  " : "") + (i / 2 + 1) + ". ") + m, "");
    A.info(z ? z.replace(/[NBRQ]/g, (x) => ({ N: "S", B: "L", R: "T", Q: "D" })[x]) : "Noch keine Züge.");
  }
  Spiele.neu("schach", {
    optionen: [["w", "Ich spiele Weiß"], ["b", "Ich spiele Schwarz"]],
    async start(api, d) {
      A = api; D = d; auswahl = null; denkt = false;
      if (!Chess) Chess = (await import("/vendor/chess.js")).Chess;
      spiel = new Chess();
      if (d.pgn) { try { spiel.loadPgn(d.pgn); } catch { spiel = new Chess(); } }
      if (!engine) {
        try {
          engine = new Worker("/vendor/stockfish.js");
          engine.onmessage = (e) => { const m = /^bestmove (\S+)/.exec(String(e.data || "")); if (m) fuchsZug(m[1]); };
          engine.postMessage("uci");
        } catch { engine = null; }
      }
      if (d.ergebnis) { malen(); return A.status(d.ergebnis); }
      weiter();
    },
    stop() { if (engine && denkt) engine.postMessage("stop"); denkt = false; },
    bericht: (api, d) => "Schach gegen den Computer, ich bin " + (d.option === "b" ? "Schwarz" : "Weiß") + ". " + (d.ergebnis ? "Ergebnis: " + d.ergebnis + " " : "")
      + "Partie: " + ((spiel && spiel.pgn({ maxWidth: 0 }).replace(/\[.*?\]\s*/g, "").replace(/\s*[*]\s*$/, "").trim()) || "noch keine Züge")
      + ". FEN: " + (spiel ? spiel.fen() : "") + ". Sag mir ehrlich, was du siehst: gute Züge, Fehler, eine Idee für den Plan.",
  });
})();
