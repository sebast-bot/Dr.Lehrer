// Wörter raten: Galgenmännchen und Wortraten (wie Wordle), auf Deutsch oder Englisch.
(function () {
  const W5 = {
    de: "APFEL BAUER BIRNE BLATT BLUME BOGEN BRIEF ERBSE FARBE FEDER FEUER FISCH FLUSS FRAGE GABEL GEIST HAFEN HONIG INSEL JACKE KAKAO KATZE KERZE KETTE KISTE KLEID KNOPF KRAFT KREIS KRONE KUGEL LAMPE LEBEN LICHT MAUER MILCH NADEL NEBEL NUDEL PAKET PFERD PILOT PIRAT PIZZA PUNKT QUARK RADIO RASEN REGEN REISE SAHNE SALAT SCHAF SPIEL STADT STEIN STERN STIFT STUHL SONNE TAFEL TASSE TIGER TISCH TORTE TRAUM VOGEL WAGEN WOLKE WOLLE ZEBRA ZWERG ACKER ADLER ANKER ANGEL BIBER EIMER FLÖTE GURKE KAMEL KREBS MOTOR OSTEN PALME REGAL SCHUH SEGEL STROM TONNE WURST KÄFER WÜSTE HÖHLE KÖNIG MÜNZE SCHAL".split(" "),
    en: "APPLE BEACH BREAD BRAIN CHAIR CHESS CLOUD DANCE DREAM EARTH FIELD FLAME GHOST GRAPE HEART HORSE HOUSE LIGHT LEMON MAGIC MONEY MOUSE MUSIC NIGHT OCEAN PAPER PIANO PLANT PLATE QUEEN RIVER ROBOT SCORE SHARK SHEEP SMILE SNAKE SPACE SPOON STORM STONE SUGAR TABLE TIGER TRAIN TRUCK WATER WHALE WORLD ZEBRA BRAVE CRANE DRIVE FROST GLOBE HONEY JUICE KNIFE LUNCH MOVIE PIZZA RADIO SALAD SKATE SPORT TOWER".split(" "),
  };
  const LANG = {
    de: "FAHRRAD MANNSCHAFT RHYTHMUS SCHMETTERLING KROKODIL BIBLIOTHEK ABENTEUER GEBURTSTAG WEIHNACHTEN SCHILDKRÖTE FUSSBALL COMPUTER HUBSCHRAUBER KÜHLSCHRANK SPAGHETTI MASCHINE TELEFON DINOSAURIER VULKAN PYRAMIDE ELEFANT ERDBEERE SCHOKOLADE KARTOFFEL MATHEMATIK GEOGRAFIE ENTDECKUNG NÄMLICH ZIEMLICH WAHRSCHEINLICH STRASSE GIRAFFE KAROTTE AUTOBAHN ZAHNBÜRSTE PAPAGEI ÜBERRASCHUNG KLASSENARBEIT SCHWIMMBAD BAHNHOF HÄNGEMATTE STAUBSAUGER BRIEFMARKE WÖRTERBUCH KÄNGURU PINGUIN RAKETE ASTRONAUT GESPENST RITTERBURG SKATEBOARD VERSTECK HIMBEERE KOMPASS LEUCHTTURM ZWILLING EICHHÖRNCHEN QUALLE".split(" "),
    en: "ELEPHANT BUTTERFLY ADVENTURE BIRTHDAY CHOCOLATE COMPUTER DINOSAUR VOLCANO PYRAMID STRAWBERRY MOUNTAIN ISLAND KNIGHT CASTLE PENGUIN ROCKET ASTRONAUT FOOTBALL LIBRARY KANGAROO DOLPHIN TELEPHONE BICYCLE RAINBOW SANDWICH BREAKFAST TEACHER SCHOOL FRIEND BEAUTIFUL WEDNESDAY TREASURE SKELETON JOURNEY WEATHER THOUSAND NEIGHBOUR LIGHTHOUSE SQUIRREL GIRAFFE".split(" "),
  };
  const TASTEN = { de: ["QWERTZUIOPÜ", "ASDFGHJKLÖÄ", "YXCVBNM"], en: ["QWERTYUIOP", "ASDFGHJKL", "ZXCVBNM"] };
  let A, D, taste = null;
  const art = () => D.option.split("-")[0], sprache = () => D.option.split("-")[1];

  function neuesWort() {
    if (art() === "wor") return A.zufall(W5[sprache()]);
    const l = LANG[sprache()].filter((w) => (A.stufe === "leicht" ? w.length <= 7 : A.stufe === "stark" ? w.length >= 9 : true));
    return A.zufall(l.length ? l : LANG[sprache()]);
  }
  function farben(tipp, wort) { // Wordle-Farben mit doppelten Buchstaben richtig
    const f = Array(5).fill("grau"), rest = {};
    for (let i = 0; i < 5; i++) if (tipp[i] === wort[i]) f[i] = "gruen"; else rest[wort[i]] = (rest[wort[i]] || 0) + 1;
    for (let i = 0; i < 5; i++) if (f[i] !== "gruen" && rest[tipp[i]]) { f[i] = "gelb"; rest[tipp[i]]--; }
    return f;
  }
  function malen() {
    const b = A.brett("sp-woerter"), g = D.g;
    if (art() === "gal") {
      const leben = { leicht: 8, mittel: 7, stark: 6 }[A.stufe] || 7, falsch = g.geraten.filter((x) => !g.wort.includes(x)).length;
      b.append(A.el("div", "galgen", "❤️".repeat(Math.max(0, leben - falsch)) + "🤍".repeat(Math.min(leben, falsch))));
      b.append(A.el("div", "wort", [...g.wort].map((x) => (g.geraten.includes(x) || D.ergebnis ? x : "_")).join(" ")));
      if (!D.ergebnis) {
        if (![...g.wort].some((x) => !g.geraten.includes(x))) A.ende("woerter", "Richtig: " + g.wort + "!");
        else if (falsch >= leben) A.ende("woerter", "Schade, das Wort war " + g.wort + ".");
        else A.status("Rate einen Buchstaben. " + (leben - falsch) + " Versuche übrig.");
      }
    } else {
      const raster = A.el("div", "wordle");
      for (let z = 0; z < 6; z++) {
        const t = g.versuche[z] || (z === g.versuche.length ? g.eingabe.padEnd(5) : "     "), f = g.versuche[z] ? farben(t, g.wort) : [];
        for (let i = 0; i < 5; i++) raster.append(A.el("span", "wz " + (f[i] || ""), t[i].trim()));
      }
      b.append(raster);
      if (!D.ergebnis) {
        if (g.versuche.includes(g.wort)) A.ende("woerter", "Geschafft in " + g.versuche.length + " Versuchen!");
        else if (g.versuche.length >= 6) A.ende("woerter", "Das Wort war " + g.wort + ".");
        else A.status("Errate das Wort mit 5 Buchstaben. Grün = richtig, Gelb = kommt vor, aber woanders.");
      }
    }
    // Tastatur, Buchstaben werden eingefärbt
    const status = {};
    if (art() === "gal") for (const x of g.geraten) status[x] = g.wort.includes(x) ? "gruen" : "grau";
    else for (const v of g.versuche) farben(v, g.wort).forEach((f, i) => { const x = v[i]; if (status[x] !== "gruen") status[x] = f === "grau" && status[x] ? status[x] : f; });
    const tast = A.el("div", "tastatur");
    for (const reihe of TASTEN[sprache()]) {
      const r = A.el("div", "tr");
      if (art() === "wor" && reihe === TASTEN[sprache()][2]) r.append(A.knopf("⏎", () => drueck("ENTER"), "tk breit"));
      for (const x of reihe) r.append(A.knopf(x, () => drueck(x), "tk " + (status[x] || "")));
      if (art() === "wor" && reihe === TASTEN[sprache()][2]) r.append(A.knopf("⌫", () => drueck("BACK"), "tk breit"));
      tast.append(r);
    }
    b.append(tast);
    A.info((sprache() === "de" ? "Deutsch" : "Englisch") + (art() === "wor" ? " · 6 Versuche" : ""));
  }
  function drueck(x) {
    const g = D.g; if (D.ergebnis) return;
    if (art() === "gal") { if (!g.geraten.includes(x)) g.geraten.push(x); }
    else if (x === "BACK") g.eingabe = g.eingabe.slice(0, -1);
    else if (x === "ENTER") { if (g.eingabe.length < 5) return A.status("Das Wort braucht 5 Buchstaben."); g.versuche.push(g.eingabe); g.eingabe = ""; }
    else if (g.eingabe.length < 5) g.eingabe += x;
    A.speichern(); malen();
  }
  Spiele.neu("woerter", {
    optionen: [["gal-de", "Galgenmännchen Deutsch"], ["wor-de", "Wortraten Deutsch"], ["gal-en", "Galgenmännchen Englisch"], ["wor-en", "Wortraten Englisch"]],
    start(api, d) {
      A = api; D = d;
      if (!d.g) d.g = { wort: neuesWort(), geraten: [], versuche: [], eingabe: "" };
      if (!taste) { taste = (e) => { if (!document.getElementById("dlgSpiel").open || e.target.tagName === "SELECT") return; const k = e.key.toUpperCase(); if (k === "ENTER" || k === "BACKSPACE") drueck(k === "ENTER" ? "ENTER" : "BACK"); else if (/^[A-ZÄÖÜ]$/.test(k)) drueck(k); }; document.addEventListener("keydown", taste); }
      malen(); if (d.ergebnis) A.status(d.ergebnis);
    },
    stop() { if (taste) document.removeEventListener("keydown", taste); taste = null; },
    bericht: (api, d) => (d.option.startsWith("gal") ? "Galgenmännchen" : "Wortraten") + " auf " + (d.option.endsWith("de") ? "Deutsch" : "Englisch") + ": " + (d.ergebnis || "noch nicht fertig") + " Das Wort war " + d.g.wort + ". Erzähl mir was Spannendes zu diesem Wort oder gib mir einen Rechtschreib-Trick dazu.",
  });
})();
