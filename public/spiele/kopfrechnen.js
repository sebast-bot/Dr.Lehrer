// Kopfrechen-Duell: 60 Sekunden, so viele Aufgaben wie möglich. Fuchs legt eine Zielmarke vor.
(function () {
  const ZEIT = 60, FUCHS = { leicht: 15, mittel: 18, stark: 20 };
  let A, D, uhr = null;
  const REKORD = "fuchs-rekord-rechnen";
  const rekord = () => (JSON.parse(localStorage.getItem(REKORD) || "{}")[A.stufe] || 0);
  const setzeRekord = (n) => { const x = JSON.parse(localStorage.getItem(REKORD) || "{}"); if (n > (x[A.stufe] || 0)) { x[A.stufe] = n; localStorage.setItem(REKORD, JSON.stringify(x)); } };
  const z = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  function aufgabe() {
    const art = A.zufall(A.stufe === "leicht" ? ["+", "-"] : A.stufe === "mittel" ? ["+", "-", "·", ":"] : ["+", "-", "·", ":", "·g", "%"]);
    if (art === "+") { const a = z(A.stufe === "leicht" ? 5 : 20, A.stufe === "leicht" ? 60 : 500), b = z(5, A.stufe === "leicht" ? 40 : 400); return [a + " + " + b, a + b]; }
    if (art === "-") { const a = z(A.stufe === "leicht" ? 20 : 100, A.stufe === "leicht" ? 100 : 900), b = z(5, a - 1); return [a + " − " + b, a - b]; }
    if (art === "·") { const a = z(2, 10), b = z(2, 10); return [a + " · " + b, a * b]; }
    if (art === ":") { const a = z(2, 10), b = z(2, 10); return [a * b + " : " + a, b]; }
    if (art === "·g") { const a = z(11, 25), b = z(3, 9); return [a + " · " + b, a * b]; }
    const n = A.zufall([2, 4, 5, 10]), m = n * z(2, 20); return ["1/" + n + " von " + m, m / n]; // Bruchteil
  }
  function malen() {
    const b = A.brett("sp-rechnen"), r = D.r;
    b.append(A.el("div", "qnr", "⏱ " + Math.max(0, Math.ceil(r.rest)) + " s · Richtig: " + r.richtig + " · Fuchs schafft " + FUCHS[A.stufe] + (rekord() ? " · Dein Rekord: " + rekord() : "")));
    if (!r.laeuft) { b.append(A.el("p", "qtext gross", r.richtig ? "Du hast " + r.richtig + " geschafft!" : "Bereit?")); b.append(A.knopf(r.richtig ? "Nochmal" : "Start!", los, "pri")); return; }
    b.append(A.el("p", "qtext gross", r.a[0] + " = ?"));
    const inp = A.el("input", "rinp"); inp.inputMode = "numeric"; inp.autocomplete = "off"; inp.setAttribute("aria-label", "Ergebnis");
    inp.onkeydown = (e) => { if (e.key === "Enter") pruefe(inp.value); };
    b.append(inp, A.knopf("OK", () => pruefe(inp.value), "pri"));
    setTimeout(() => inp.focus(), 30);
  }
  function pruefe(w) {
    const r = D.r; if (!r.laeuft || w.trim() === "") return;
    if (Number(w.replace(",", ".")) === r.a[1]) { r.richtig++; A.status("✓"); } else { r.falsch.push(r.a[0] + " = " + r.a[1]); A.status("✗ " + r.a[0] + " = " + r.a[1]); }
    r.a = aufgabe(); malen();
  }
  function los() {
    clearInterval(uhr);
    const r = D.r; Object.assign(r, { laeuft: true, rest: ZEIT, richtig: 0, falsch: [], a: aufgabe(), ende: Date.now() + ZEIT * 1000 }); delete D.ergebnis;
    A.status("Los!"); malen();
    uhr = setInterval(() => {
      r.rest = (r.ende - Date.now()) / 1000;
      const anz = document.querySelector(".sp-rechnen .qnr"); if (anz) anz.textContent = anz.textContent.replace(/^⏱ \d+/, "⏱ " + Math.max(0, Math.ceil(r.rest)));
      if (r.rest > 0) return;
      clearInterval(uhr); r.laeuft = false; setzeRekord(r.richtig);
      A.ende("kopfrechnen", r.richtig + " Aufgaben richtig" + (r.richtig >= FUCHS[A.stufe] ? ", du hast Fuchs geschlagen!" : ", Fuchs hatte " + FUCHS[A.stufe] + ".")); malen();
    }, 250);
  }
  Spiele.neu("kopfrechnen", {
    start(api, d) { A = api; D = d; d.r = d.r || {}; d.r.laeuft = false; malen(); A.status(d.ergebnis || "60 Sekunden, so viele Aufgaben wie möglich."); },
    stop() { clearInterval(uhr); if (D && D.r) D.r.laeuft = false; },
    bericht: (api, d) => "Kopfrechen-Duell: " + (d.ergebnis || "noch nicht gespielt") + (d.r.falsch && d.r.falsch.length ? " Falsch hatte ich: " + d.r.falsch.join("; ") + "." : "") + " Zeig mir einen Rechentrick, der mir hilft.",
  });
})();
