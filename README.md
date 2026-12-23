# GameMatch

„Was spielen wir heute Abend?“ Vergleicht Steam-Bibliotheken einer Gruppe. Live: https://gamematch.eu

- `public/`: Website ohne Build-Schritt
- `serverless/gruppe.mjs`: `POST /api/gruppe`, dort steht auch die gepflegte Vorschlagsliste `SUGGESTIONS`
- Umgebungsvariablen in Netlify: `STEAM_API_KEY`, `TWITCH_CLIENT_ID`, `TWITCH_CLIENT_SECRET`

Die frühere Version mit KI-Beratung und Community liegt im Verlauf bis Commit `7ba4f54`.
