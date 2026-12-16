# Fuchs-App

Ein Gesprächspartner und Mentor für Schüler der Oberschule in Sachsen: redet über alles, was das Kind interessiert, kennt den sächsischen Lehrplan, sucht live im Internet und hört zu, wenn man das Mikro gedrückt hält (wie bei WhatsApp).

## Online stellen (einmalig, ca. 10 Minuten)

1. **Schlüssel holen:** Auf https://console.anthropic.com anmelden, links auf „API Keys“, dann „Create Key“. Den Schlüssel (beginnt mit `sk-ant-`) kopieren. Guthaben unter „Billing“ prüfen.
2. **Vercel-Konto:** Auf https://vercel.com auf „Sign Up“ und „Continue with GitHub“ tippen.
3. **Projekt anlegen:** In Vercel „Add New…“ → „Project“ → bei `fuchs-app` auf „Import“.
4. **Schlüssel eintragen:** Unter „Environment Variables“ eintragen:
   - Name `ANTHROPIC_API_KEY`, Wert: der Schlüssel aus Schritt 1
   - Name `APP_CODE`, Wert: ein Zugangscode, den nur ihr kennt (z.B. ein Wort und eine Zahl)
5. **Deploy** tippen. Nach etwa einer Minute gibt es einen Link, z.B. `fuchs-app.vercel.app`.
6. Den Link auf dem Handy öffnen, Einrichtung ausfüllen (Zugangscode, Name, Klasse) und über das Browser-Menü „Zum Startbildschirm hinzufügen“.

## Optional: eigene Vorlese-Stimme

Ohne weitere Einstellung liest die Fuchs-App mit einer deutschen Stimme des Handys vor. Für eine feste, junge Männerstimme: ein Konto bei https://elevenlabs.io anlegen und in Vercel `ELEVENLABS_API_KEY` (und optional `ELEVENLABS_VOICE_ID`) eintragen, dann neu deployen.

## Technik

- `public/` – die App (eine Seite, läuft im Browser, als App installierbar)
- `api/chat.js` – spricht mit Claude (Modell `claude-opus-5-5`, Websuche, Lehrplan Sachsen)
- `api/tts.js` – optionale Vorlese-Stimme über ElevenLabs
- Gedächtnis und Eltern-Übersicht werden auf dem Gerät gespeichert.
