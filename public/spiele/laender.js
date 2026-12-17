// Länderquiz: Flaggen, Hauptstädte und Länder auf der Karte (Bilder von flagcdn.com und Wikimedia Commons).
(function () {
  // Kürzel | deutscher Name | Hauptstadt | englischer Name (für die Karten auf Wikimedia Commons)
  const EUROPA = `de|Deutschland|Berlin|Germany;fr|Frankreich|Paris|France;it|Italien|Rom|Italy;es|Spanien|Madrid|Spain;pt|Portugal|Lissabon|Portugal;gb|Großbritannien|London|United Kingdom;ie|Irland|Dublin|Ireland;is|Island|Reykjavík|Iceland;nl|Niederlande|Amsterdam|Netherlands;be|Belgien|Brüssel|Belgium;lu|Luxemburg|Luxemburg|Luxembourg;ch|Schweiz|Bern|Switzerland;at|Österreich|Wien|Austria;pl|Polen|Warschau|Poland;cz|Tschechien|Prag|Czech Republic;sk|Slowakei|Bratislava|Slovakia;hu|Ungarn|Budapest|Hungary;dk|Dänemark|Kopenhagen|Denmark;no|Norwegen|Oslo|Norway;se|Schweden|Stockholm|Sweden;fi|Finnland|Helsinki|Finland;ee|Estland|Tallinn|Estonia;lv|Lettland|Riga|Latvia;lt|Litauen|Vilnius|Lithuania;by|Belarus|Minsk|Belarus;ua|Ukraine|Kyjiw|Ukraine;md|Moldau|Chișinău|Moldova;ro|Rumänien|Bukarest|Romania;bg|Bulgarien|Sofia|Bulgaria;gr|Griechenland|Athen|Greece;tr|Türkei|Ankara|Turkey;hr|Kroatien|Zagreb|Croatia;si|Slowenien|Ljubljana|Slovenia;ba|Bosnien und Herzegowina|Sarajevo|Bosnia and Herzegovina;rs|Serbien|Belgrad|Serbia;me|Montenegro|Podgorica|Montenegro;al|Albanien|Tirana|Albania;mk|Nordmazedonien|Skopje|North Macedonia;cy|Zypern|Nikosia|Cyprus;mt|Malta|Valletta|Malta`;
  const WELT = `us|USA|Washington|United States;ca|Kanada|Ottawa|Canada;mx|Mexiko|Mexiko-Stadt|Mexico;br|Brasilien|Brasília|Brazil;ar|Argentinien|Buenos Aires|Argentina;cl|Chile|Santiago de Chile|Chile;co|Kolumbien|Bogotá|Colombia;pe|Peru|Lima|Peru;cu|Kuba|Havanna|Cuba;jp|Japan|Tokio|Japan;cn|China|Peking|China;kr|Südkorea|Seoul|South Korea;in|Indien|Neu-Delhi|India;th|Thailand|Bangkok|Thailand;vn|Vietnam|Hanoi|Vietnam;id|Indonesien|Jakarta|Indonesia;au|Australien|Canberra|Australia;nz|Neuseeland|Wellington|New Zealand;eg|Ägypten|Kairo|Egypt;ma|Marokko|Rabat|Morocco;za|Südafrika|Pretoria|South Africa;ke|Kenia|Nairobi|Kenya;ng|Nigeria|Abuja|Nigeria;sa|Saudi-Arabien|Riad|Saudi Arabia;ae|Vereinigte Arabische Emirate|Abu Dhabi|United Arab Emirates;il|Israel|Jerusalem|Israel;ru|Russland|Moskau|Russia;ir|Iran|Teheran|Iran;pk|Pakistan|Islamabad|Pakistan;ph|Philippinen|Manila|Philippines`;
  const liste = (t) => t.split(";").map((z) => { const [k, name, stadt, en] = z.split("|"); return { k, name, stadt, en }; });
  const EU = liste(EUROPA), ALLE = EU.concat(liste(WELT));
  const RUNDE = 10;
  let A, D, laeuft = 0;

  const pool = () => (A.stufe === "leicht" ? EU.slice(0, 24) : A.stufe === "mittel" ? EU : ALLE);
  async function karte(l) { // Lagekarte von Wikimedia Commons
    const titel = EU.includes(l) ? "File:" + l.en + " in Europe (-rivers -mini map).svg" : "File:" + l.en + " (orthographic projection).svg";
    try {
      const r = await fetch("https://commons.wikimedia.org/w/api.php?action=query&format=json&origin=*&prop=imageinfo&iiprop=url&iiurlwidth=600&titles=" + encodeURIComponent(titel));
      const p = Object.values((await r.json()).query.pages)[0];
      return p.imageinfo ? { src: p.imageinfo[0].thumburl, seite: p.imageinfo[0].descriptionurl } : null;
    } catch { return null; }
  }
  function neueFrage() {
    const q = D.q, rest = pool().filter((l) => !q.gehabt.includes(l.k)), l = A.zufall(rest.length ? rest : pool());
    q.gehabt.push(l.k);
    q.frage = { k: l.k, wahl: A.mischen([l, ...A.mischen(pool().filter((x) => x !== l)).slice(0, 3)]).map((x) => x.k) };
    A.speichern();
  }
  async function malen() {
    const q = D.q, f = q.frage, nr = ++laeuft, l = ALLE.find((x) => x.k === f.k), modus = D.option;
    const b = A.brett("sp-quiz");
    b.append(A.el("div", "qnr", "Frage " + q.nr + " von " + RUNDE + " · Punkte: " + q.punkte));
    const bild = A.el("div", "qbild"); b.append(bild);
    if (modus === "flagge") { const i = A.el("img"); i.src = "https://flagcdn.com/w320/" + l.k + ".png"; i.alt = "Flagge"; bild.append(i); b.append(A.el("p", "qtext", "Zu welchem Land gehört diese Flagge?")); }
    if (modus === "stadt") b.append(A.el("p", "qtext gross", "Was ist die Hauptstadt von " + l.name + "?"));
    if (modus === "karte") {
      b.append(A.el("p", "qtext", "Welches Land ist auf der Karte markiert?"));
      bild.textContent = "Karte lädt …";
      const k = await karte(l); if (nr !== laeuft) return;
      bild.textContent = "";
      if (k) { const i = A.el("img"); i.src = k.src; i.alt = "Karte"; bild.append(i, A.el("small", "", "Karte: Wikimedia Commons")); } else { neueFrage(); return malen(); }
    }
    const antw = A.el("div", "qwahl");
    for (const k of f.wahl) {
      const x = ALLE.find((y) => y.k === k);
      antw.append(A.knopf(modus === "stadt" ? x.stadt : x.name, () => antworte(k), "sp-k" + (f.antwort ? (k === f.k ? " richtig" : k === f.antwort ? " falsch" : "") : "")));
    }
    b.append(antw);
    if (f.antwort) b.append(A.knopf(q.nr >= RUNDE ? "Ergebnis ansehen" : "Nächste Frage", weiter, "pri"));
    A.info(modus === "stadt" ? "" : "Tipp: Flaggen und Karten wiederholen sich nicht innerhalb einer Runde.");
  }
  function antworte(k) {
    const q = D.q; if (q.frage.antwort || D.ergebnis) return;
    q.frage.antwort = k;
    const l = ALLE.find((x) => x.k === q.frage.k);
    if (k === q.frage.k) { q.punkte++; A.status("Richtig! " + l.name + ", Hauptstadt " + l.stadt + "."); }
    else { q.fehler.push(l.name); A.status("Leider nein: Das war " + l.name + " (Hauptstadt " + l.stadt + ")."); }
    A.speichern(); malen();
  }
  function weiter() {
    const q = D.q;
    if (q.nr >= RUNDE) { A.ende("laender", q.punkte + " von " + RUNDE + " richtig!"); A.brett("sp-quiz").append(A.el("p", "qtext gross", "🌍 " + q.punkte + " von " + RUNDE)); return; }
    q.nr++; neueFrage(); A.status(""); malen();
  }
  Spiele.neu("laender", {
    optionen: [["flagge", "Flaggen"], ["stadt", "Hauptstädte"], ["karte", "Länder auf der Karte"]],
    start(api, d) {
      A = api; D = d;
      if (!d.q) { d.q = { nr: 1, punkte: 0, fehler: [], gehabt: [] }; neueFrage(); }
      if (d.ergebnis) { A.brett("sp-quiz").append(A.el("p", "qtext gross", "🌍 " + d.q.punkte + " von " + RUNDE)); return A.status(d.ergebnis); }
      A.status("Los geht's!"); malen();
    },
    bericht: (api, d) => "Länderquiz (" + { flagge: "Flaggen", stadt: "Hauptstädte", karte: "Karte" }[d.option] + "): " + (d.ergebnis || d.q.punkte + " Punkte bisher") + (d.q.fehler.length ? " Nicht gewusst: " + d.q.fehler.join(", ") + "." : "") + " Erzähl mir was Spannendes über eins dieser Länder.",
  });
})();
