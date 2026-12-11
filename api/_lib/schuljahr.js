// Schuljahres-Roadmap Oberschule Sachsen (Lehrpläne 2019, Lehrplan-Datenbank Schulportal Sachsen).
// Zeitrichtwerte (Ustd.) stehen im Lehrplan; die Monate sind eine Schätzung, weil jede Schule
// die Reihenfolge und das Tempo selbst festlegt. Fuchs gleicht das im Gespräch mit dem Kind ab.

// Schuljahr in Sachsen: Start Mitte August, Herbstferien Oktober, Weihnachtsferien,
// Halbjahresinformation + Winterferien Februar, Osterferien, Ende Ende Juni/Anfang Juli.
// Monat -> Anteil des Schuljahres, der ungefähr geschafft ist (0 = Start, 1 = Ende).
const FORTSCHRITT = { 8: 0.0, 9: 0.08, 10: 0.18, 11: 0.27, 12: 0.38, 1: 0.47, 2: 0.55, 3: 0.65, 4: 0.75, 5: 0.85, 6: 0.95, 7: 1.0 };

export function schuljahrStand(date = new Date()) {
  const m = Number(date.toLocaleString("en-US", { month: "numeric", timeZone: "Europe/Berlin" }));
  const d = Number(date.toLocaleString("en-US", { day: "numeric", timeZone: "Europe/Berlin" }));
  const a = FORTSCHRITT[m] ?? 0;
  const b = FORTSCHRITT[m === 7 ? 7 : (m % 12) + 1] ?? 1;
  return Math.min(1, a + ((b - a) * (d - 1)) / 31);
}

// Fächer Klasse 5: Lernbereiche in Lehrplan-Reihenfolge mit Zeitrichtwert
export const KLASSE5 = {
  Mathematik: { lb: [
    ["Natürliche Zahlen", 34, "große Zahlen, Runden, Stellenwerttafel, Zehnerpotenzen, schriftlich rechnen inkl. schriftliche Division durch einstellige Zahlen, Überschlag, Rechenvorteile, Quadratzahlen bis 20², einfache Gleichungen durch Probieren und Umkehraufgaben, Teiler, Vielfache, Teilbarkeitsregeln (3, 4, 6), Primzahlen, Sieb des Eratosthenes"],
    ["Gemeine Brüche, Dezimalzahlen und Größen", 34, "Brüche an Figuren und am Zahlenstrahl, echte/unechte Brüche, Zehnerbrüche <-> Dezimalzahlen, vergleichen, ordnen, runden, Dezimalzahlen addieren/subtrahieren, mal/geteilt durch einstellige Zahlen und Zehnerpotenzen, erster Blick auf Prozent, Sachaufgaben mit Geld, Länge, Masse, Zeit, Einheiten umrechnen (dezi, zenti, milli)"],
    ["Geometrische Grundformen", 20, "Koordinatensystem (1. Quadrant), parallel/senkrecht, Winkel messen und zeichnen (Geodreieck), Würfel: Netz, Schrägbild, Umfang und Flächeninhalt zusammengesetzter Rechtecksfiguren, Flächeneinheiten, Oberfläche und Volumen des Würfels"],
    ["Symmetrie und deckungsgleiche Figuren", 12, "Achsenspiegelung, Verschiebung, Symmetrieachsen, symmetrische und deckungsgleiche Figuren zeichnen, auch im Koordinatensystem"],
  ], arbeit: "Klassenarbeiten meist nach jedem großen Lernbereich: Kopfrechnen/Überschlag, schriftliches Rechnen, Textaufgaben mit Antwortsatz, bei Geometrie sauber zeichnen mit Geodreieck." },
  Deutsch: { lb: [
    ["Gewusst wie (Lern- und Arbeitstechniken)", 15, "Lesestrategien, Texte planen und überarbeiten, Fehlerkartei, Wörterbuch, Internetrecherche, Gesprächsregeln, Merkstrategien"],
    ["Über mich und andere: Heimat", 10, "Orts- und Heimatsagen, E-Mail und Brief schreiben, Selbstvorstellung, kurzer Vortrag"],
    ["Entdeckungen: Natur und Geschichte", 15, "Sachtexte, Natur- und Jahreszeitengedichte, Gedicht vortragen, Gegenstände und Vorgänge beschreiben"],
    ["Die Welt der Bücher: Bibliotheken", 20, "Bibliothek und Katalog, Klassenlektüre, Lesetagebuch, Buch vorstellen, Perspektivwechsel, Tagebucheintrag"],
    ["Fantasie und Wirklichkeit: Märchenhaftes und Unglaubliches", 20, "Volks- und Kunstmärchen, Fantasiegeschichten, Nacherzählen, Spannungsbogen, darstellendes Spiel"],
  ], begleitend: ["Schritt für Schritt: Wort – Satz – Text", 45, "läuft das ganze Jahr nebenher: Wortarten (Verb mit Zeitformen, Substantiv/Artikel mit Fällen, Adjektiv-Steigerung, Pronomen), Satzglieder (Subjekt, Prädikat, Dativ- und Akkusativobjekt) mit Umstell-, Frage- und Weglassprobe, Satzarten, Haupt- und Nebensatz, Kommas (Aufzählung, Nebensatz, wörtliche Rede), Rechtschreibung: kurze/lange Vokale, s-Laute, Groß-/Kleinschreibung, Worttrennung, -ig/-lich/-isch, Lernwörter"],
    arbeit: "Typisch: Diktat oder Rechtschreibtest, Grammatiktest (Wortarten, Satzglieder), Aufsatz (Erzählung, Nacherzählung, Beschreibung, Brief/E-Mail), Gedicht auswendig vortragen, Buchvorstellung." },
  Englisch: { lb: [
    ["Me and others", 30, "sich und Familie und Freunde vorstellen, Alltag; simple present, have got, Fragen und Verneinung mit do/does"],
    ["My world", 30, "Zuhause, Wohnort, Schule und Schultag, Uhrzeit; there is/are, Präpositionen, present progressive"],
    ["Hobbies and leisure", 30, "Hobbys, Sport, Medien, Vorlieben (I like/love/hate ...ing), can/can't, Häufigkeitsadverbien"],
    ["Life on earth", 30, "Tiere, Natur, Wetter, Monate, Jahreszeiten; Steigerung (Vergleiche), Plural"],
    ["Healthy life / Me as a consumer", 25, "Essen, Trinken, Kleidung, Körper, Einkaufen, Mengen (some/any, much/many), Preise; simple past (regelmäßig/unregelmäßig) kommt meist im 2. Halbjahr"],
    ["The world of English", 10, "Großbritannien, englischsprachige Länder, Feste und Feiertage (Halloween, Bonfire Night, Christmas)"],
  ], arbeit: "Vokabeltests fast jede Woche, Klassenarbeiten mit Hören, Lesen, Grammatik-Lückentext, kurzer Text über sich. Konnektoren: and, but, so, first, then, because. Lautschrift lesen.", hinweis: "Die Reihenfolge folgt meist dem Lehrbuch (z.B. Green Line, Access, Lighthouse); frag nach Unit und Buch." },
  Geographie: { lb: [
    ["Unsere Erde", 0, "Kontinente und Ozeane, Globus, Karte, Atlas, Gradnetz-Anfänge, Erdbewegungen: Tag/Nacht, Jahreszeiten, Mondphasen, Gezeiten"],
    ["Orientierung in Deutschland", 0, "Bundesländer und Hauptstädte, Nachbarländer, Großlandschaften, Flüsse, Maßstab und Entfernungen messen, thematische Karten"],
    ["Nord- und Ostseeküste", 0, "Inseln, Halbinseln, Flach- und Steilküste, Watt und Gezeiten, Küstenschutz, Tourismus"],
    ["Tiefland", 0, "Landschaften und Flüsse, Landwirtschaft, Braunkohle und Rekultivierung (Lausitz!)"],
    ["Ausgewählte Ballungsgebiete", 0, "Wirtschaftsbereiche, Ruhrgebiet, München"],
    ["Mittelgebirgsland", 0, "Mittelgebirge, Gesteinsarten (Granit, Sandstein, Basalt, Schiefer), Wirkung von fließendem Wasser, Talsperren, Forstwirtschaft (Oberlausitzer Bergland, Zittauer Gebirge, Elbsandstein)"],
  ], arbeit: "Tests mit stummer Karte (Bundesländer, Hauptstädte, Flüsse, Gebirge), Atlasarbeit, Maßstab rechnen, Begriffe erklären." },
  Biologie: { lb: [
    ["Merkmale des Lebens", 2, "Kennzeichen von Lebewesen"],
    ["Fische", 11, "Körperbau, Flossen, Kiemenatmung, Fortpflanzung, Lebensraum Wasser"],
    ["Lurche und Kriechtiere", 11, "wechselwarm, Metamorphose beim Frosch, Haut- und Lungenatmung, Bestimmungsschlüssel"],
    ["Vögel", 10, "Federn, Leichtbau und Fliegen, Schnabelformen, Brutpflege, Nesthocker/Nestflüchter"],
    ["Säugetiere", 16, "Fell, gleichwarm, Skelett, Gebiss und Ernährung (Pflanzen-, Fleisch-, Allesfresser), Säugen, Haus- und Nutztiere, Artenschutz"],
  ], arbeit: "Kurze Tests: Merkmale der Wirbeltierklassen vergleichen (Tabelle!), Fachbegriffe, beschriftete Skizzen." },
  Geschichte: { lb: [
    ["Begegnung mit Geschichte im Alltag", 4, "Quellen und Medien, was ist Geschichte, Zeitleiste"],
    ["Auf den Spuren früher Menschen", 14, "Altsteinzeit, Jungsteinzeit (Sesshaftwerdung), Metallzeit, Ägypten als Hochkultur (Nil, Pharao, Pyramiden, Hieroglyphen)"],
    ["Griechenland als Wurzel Europas", 7, "Olympische Spiele, Polis, Demokratie in Athen um 500 v. Chr., Theater, Archäologie (Troja, Schliemann)"],
  ], arbeit: "Kurze Leistungskontrollen: Zeitleiste ordnen, Begriffe, Quellen beschreiben." },
};

export const GRUNDLAGEN_KL4 = "Aus Klasse 3/4 (Grundschule Sachsen) sollte er mitbringen: Mathe: Zahlen bis 1 Million, Einmaleins sicher, schriftliche Addition, Subtraktion und Multiplikation, Größen (Geld, Länge, Masse, Zeit, Volumen) umrechnen, Vierecke, Umfang/Fläche einfach, Achsensymmetrie, Tabellen und Diagramme. Deutsch: Wortarten Nomen/Verb/Adjektiv, Zeitformen Präsens/Präteritum/Perfekt, Satzglieder Subjekt/Prädikat, Grundregeln der Rechtschreibung (Groß bei Nomen, Doppelkonsonant, ie, Ableiten ä/äu, Verlängern b/p d/t g/k), Geschichten schreiben. Englisch: Grundwortschatz zu Familie, Schule, Tieren, Essen, Farben, Zahlen, einfache Sätze. Sachunterricht: Sachsen, Karten lesen, Himmelsrichtungen, Pflanzen und Tiere. Lücken hier bremsen in Kl. 5 am meisten (v.a. Einmaleins, schriftliches Rechnen, Grundregeln der Rechtschreibung).";

export const AUSBLICK_KL6 = "Klasse 6 bringt: Mathe: Bruchrechnung komplett (Erweitern, Kürzen, alle Grundrechenarten), Zuordnungen und Dreisatz, Winkelsätze und Dreiecke, Quader und Prismen, Zufall und Häufigkeit. Deutsch: Partizip, Plusquamperfekt, Aktiv/Passiv, das/dass, Sagen und Helden, Balladen, Spannungsgeschichten. Englisch: simple past ausgebaut, going-to-future, will-future, Vergleiche, mehr Lesen und Schreiben. Geographie: Europa (Staaten und Hauptstädte, Klima, Norden, Alpen, Süden mit Vulkanen). Biologie: Pflanzen, Mikroskop und Zelle, Wirbellose. Geschichte: Rom, Mittelalter, Stadt im Mittelalter. Neu: Physik ab Klasse 6. Ab Klasse 7 Trennung in Haupt- und Realschulbildungsgang; die Bildungsempfehlung am Ende von Kl. 6 entscheidet mit, auch ein Wechsel aufs Gymnasium ist dann möglich.";

// Schätzt pro Fach, welcher Lernbereich gerade dran ist.
export function roadmapKlasse5(date = new Date()) {
  const f = schuljahrStand(date);
  const zeilen = [];
  for (const [fach, info] of Object.entries(KLASSE5)) {
    const lb = info.lb;
    const summe = lb.reduce((s, x) => s + (x[1] || 1), 0);
    let acc = 0, jetzt = 0;
    for (let i = 0; i < lb.length; i++) { const w = (lb[i][1] || 1) / summe; if (f >= acc) jetzt = i; acc += w; }
    const teile = lb.map((x, i) => `${i + 1}. ${x[0]}${x[1] ? ` (${x[1]} Std.)` : ""}${i === jetzt ? " <- VERMUTLICH GERADE DRAN" : i === jetzt + 1 ? " <- als Nächstes" : i < jetzt ? " (wahrscheinlich schon gehabt)" : ""}: ${x[2]}`);
    zeilen.push(`${fach}:\n${teile.join("\n")}${info.begleitend ? `\nBegleitend: ${info.begleitend[0]} (${info.begleitend[1]} Std.): ${info.begleitend[2]}` : ""}\nKlassenarbeiten: ${info.arbeit}${info.hinweis ? "\n" + info.hinweis : ""}`);
  }
  return `SCHULJAHRES-ROADMAP KLASSE 5, OBERSCHULE SACHSEN (Lehrplan 2019). Schuljahr zu ca. ${Math.round(f * 100)} % geschafft. Die Markierungen sind nur eine Schätzung nach Datum; Schulen wählen Reihenfolge und Tempo selbst. Gleich das mit ihm ab und merk dir im Profil unter "themen", was wirklich dran ist.\n\n${zeilen.join("\n\n")}\n\nGRUNDLAGEN: ${GRUNDLAGEN_KL4}\n\nAUSBLICK: ${AUSBLICK_KL6}`;
}
